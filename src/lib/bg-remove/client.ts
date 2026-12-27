/**
 * Page-side wrapper around the Background Remover worker.
 * Cancel terminates the worker, which stops any download or inference at once.
 */
import {
  BgRemoveError,
  checkImageFile,
  checkImageSize,
  classifyError,
  readImageHeader,
} from './core'
import type { Phase, Provider, WorkerRequest, WorkerResponse } from './protocol'

export interface Progress {
  phase: Phase
  loaded: number
  total: number
}

export interface RemoveResult {
  blob: Blob
  width: number
  height: number
  provider: Provider
  fellBack: boolean
  emptyResult: boolean
  threads: number
  timings: Record<string, number>
}

const PREFER_CPU_KEY = 'convertdox:bg-remove:prefer-cpu:v1'

function readPreferCpu(): boolean {
  try { return localStorage.getItem(PREFER_CPU_KEY) === '1' } catch { return false }
}
function rememberPreferCpu() {
  try { localStorage.setItem(PREFER_CPU_KEY, '1') } catch { /* storage disabled */ }
}

/** Opens the photo with its EXIF orientation applied and checks its size first. */
export async function decodePhoto(file: Blob): Promise<ImageBitmap> {
  const head = new Uint8Array(await file.slice(0, 256 * 1024).arrayBuffer())
  checkImageFile(file.size, readImageHeader(head))
  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch (error) {
    throw new BgRemoveError(classifyError(error) === 'low-memory' ? 'low-memory' : 'unsupported-image', undefined, { cause: error })
  }
  try {
    checkImageSize(bitmap.width, bitmap.height)
  } catch (error) {
    bitmap.close()
    throw error
  }
  return bitmap
}

export class BgRemoverClient {
  private worker: Worker | null = null
  private pending: { reject: (error: unknown) => void } | null = null

  private getWorker(): Worker {
    if (!this.worker) {
      this.worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module', name: 'bg-remove' })
    }
    return this.worker
  }

  private request<T>(message: WorkerRequest, transfer: Transferable[], handle: (msg: WorkerResponse, resolve: (value: T) => void, reject: (error: unknown) => void) => void): Promise<T> {
    if (this.pending) return Promise.reject(new BgRemoveError('failed', 'Already working on a photo.'))
    const worker = this.getWorker()
    return new Promise<T>((resolve, reject) => {
      const cleanup = () => {
        worker.removeEventListener('message', onMessage)
        worker.removeEventListener('error', onError)
        this.pending = null
      }
      const onMessage = (event: MessageEvent<WorkerResponse>) => {
        handle(event.data, value => { cleanup(); resolve(value) }, error => { cleanup(); reject(error) })
      }
      const onError = (event: ErrorEvent) => {
        event.preventDefault()
        cleanup()
        this.terminate()
        const detail = event.message || 'The background removal worker stopped unexpectedly.'
        reject(new BgRemoveError(classifyError(new Error(detail)), undefined, { cause: detail }))
      }
      this.pending = { reject: error => { cleanup(); reject(error) } }
      worker.addEventListener('message', onMessage)
      worker.addEventListener('error', onError)
      worker.postMessage(message, transfer)
    })
  }

  isModelCached(): Promise<boolean> {
    return this.request<boolean>({ type: 'check-cache' }, [], (msg, resolve) => {
      if (msg.type === 'cache-status') resolve(msg.cached)
    })
  }

  async remove(file: Blob, options: { allowDownload: boolean; onProgress?: (progress: Progress) => void }): Promise<RemoveResult> {
    const bitmap = await decodePhoto(file)
    const timings: Record<string, number> = {}
    const preferCpu = readPreferCpu()
    return this.request<RemoveResult>(
      { type: 'remove', bitmap, allowDownload: options.allowDownload, preferCpu },
      [bitmap],
      (msg, resolve, reject) => {
        switch (msg.type) {
          case 'progress':
            options.onProgress?.({ phase: msg.phase, loaded: msg.loaded, total: msg.total })
            break
          case 'timing':
            timings[msg.name] = Math.round(msg.ms)
            break
          case 'needs-download':
            reject(new BgRemoveError('cancelled', 'The model needs to be downloaded first.'))
            break
          case 'error': {
            const error = new BgRemoveError(msg.code, msg.message, { cause: msg.detail })
            if (msg.detail) console.warn('[bg-remove]', msg.detail)
            reject(error)
            break
          }
          case 'done':
            if (msg.fellBack) rememberPreferCpu()
            resolve({ ...msg, timings })
            break
        }
      },
    )
  }

  /** Stops any download or processing immediately. The next call starts a fresh worker. */
  cancel() {
    const pending = this.pending
    this.terminate()
    pending?.reject(new BgRemoveError('cancelled'))
  }

  private terminate() {
    this.worker?.terminate()
    this.worker = null
  }

  dispose() {
    this.cancel()
  }
}
