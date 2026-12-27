/// <reference lib="webworker" />
/**
 * Background Remover worker. Runs BiRefNet Lite with ONNX Runtime Web so the page
 * stays responsive. Photos never leave this worker except as the finished PNG
 * returned to the page.
 *
 * WebGPU adapter checks follow BG0 (Apache-2.0); see core.ts and /third-party-notices.
 */
import type * as Ort from 'onnxruntime-web'
import {
  ADAPTER_TIMEOUT_MS,
  BgRemoveError,
  ERROR_MESSAGES,
  MODEL,
  MODEL_CACHE,
  MODEL_URL,
  ORT_BASE_PATH,
  ORT_ENTRY,
  ORT_WASM,
  adapterSupportsModel,
  canUseOnnxWebGpu,
  classifyError,
  downloadVerified,
  isNearlyEmpty,
  logitsToAlpha,
  maskStats,
  rgbaToTensor,
  type AdapterLike,
} from './core'
import type { WorkerRequest, WorkerResponse, Provider } from './protocol'

declare const self: DedicatedWorkerGlobalScope

type OrtModule = typeof Ort

let ortPromise: Promise<OrtModule> | null = null
const sessions = new Map<Provider, Promise<Ort.InferenceSession>>()
/** Kept only when the browser refused to cache the model. */
let uncachedModel: Uint8Array<ArrayBuffer> | null = null

function post(message: WorkerResponse, transfer: Transferable[] = []) {
  self.postMessage(message, transfer)
}

async function loadOrt(): Promise<OrtModule> {
  if (!ortPromise) {
    ortPromise = (async () => {
      const base = new URL(ORT_BASE_PATH, self.location.origin).href
      let ort: OrtModule
      try {
        ort = await import(/* webpackIgnore: true */ `${base}${ORT_ENTRY}`)
      } catch (error) {
        throw new BgRemoveError(navigator.onLine ? 'network' : 'offline', undefined, { cause: error })
      }
      ort.env.wasm.wasmPaths = base
      // Fetch the runtime ourselves so it is kept in Cache Storage (works offline later)
      // and so a failed download gets a clear message.
      ort.env.wasm.wasmBinary = await getRuntimeWasm(`${base}${ORT_WASM}`)
      ort.env.wasm.numThreads = self.crossOriginIsolated
        ? Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 2) - 1))
        : 1
      ort.env.logLevel = 'error'
      return ort
    })()
    ortPromise.catch(() => { ortPromise = null })
  }
  return ortPromise
}

async function getRuntimeWasm(url: string): Promise<ArrayBuffer> {
  const cache = await openCache()
  const hit = cache ? await cache.match(url) : undefined
  if (hit) return hit.arrayBuffer()
  let response: Response
  try {
    response = await fetch(url)
  } catch (error) {
    throw new BgRemoveError(navigator.onLine ? 'network' : 'offline', undefined, { cause: error })
  }
  if (!response.ok) throw new BgRemoveError('network', `${ERROR_MESSAGES.network} (HTTP ${response.status})`)
  const bytes = await response.arrayBuffer().catch(error => {
    throw new BgRemoveError('network', undefined, { cause: error })
  })
  try {
    await cache?.put(url, new Response(bytes.slice(0), { headers: { 'content-type': 'application/wasm' } }))
  } catch {
    // Storage full or disabled: the browser's HTTP cache still applies.
  }
  return bytes
}

async function openCache(): Promise<Cache | null> {
  try {
    return typeof caches === 'undefined' ? null : await caches.open(MODEL_CACHE)
  } catch {
    return null
  }
}

export async function isModelCached(): Promise<boolean> {
  if (uncachedModel) return true
  const cache = await openCache()
  return Boolean(cache && (await cache.match(MODEL_URL)))
}

/**
 * Returns the model bytes from Cache Storage, or downloads and verifies them.
 * Only bytes that passed the size and SHA-256 check are ever written to the cache.
 */
async function getModelBytes(allowDownload: boolean): Promise<Uint8Array<ArrayBuffer>> {
  if (uncachedModel) return uncachedModel
  const cache = await openCache()
  const hit = cache ? await cache.match(MODEL_URL) : undefined
  if (hit) return new Uint8Array(await hit.arrayBuffer())

  if (!allowDownload) {
    post({ type: 'needs-download' })
    throw new BgRemoveError('cancelled', 'Model download not confirmed')
  }
  if (!navigator.onLine) throw new BgRemoveError('offline')

  const started = performance.now()
  const bytes = await downloadVerified(
    { url: MODEL_URL, bytes: MODEL.bytes, sha256: MODEL.sha256 },
    (url, init) => fetch(url, { ...init, mode: 'cors', credentials: 'omit', cache: 'no-store' }),
    (loaded, total) => post({ type: 'progress', phase: 'download', loaded, total }),
  )
  post({ type: 'timing', name: 'download', ms: performance.now() - started })

  let cached = false
  if (cache) {
    try {
      await cache.put(
        MODEL_URL,
        new Response(bytes, { headers: { 'content-type': 'application/octet-stream', 'content-length': String(bytes.byteLength) } }),
      )
      cached = true
    } catch {
      // Storage full or disabled: keep the model for this visit only.
    }
  }
  if (!cached) uncachedModel = bytes
  return bytes
}

async function webGpuUsable(): Promise<boolean> {
  const gpu = (navigator as Navigator & { gpu?: { requestAdapter: () => Promise<AdapterLike | null> } }).gpu
  if (!canUseOnnxWebGpu(navigator.userAgent, Boolean(gpu)) || !gpu) return false
  try {
    let timer: ReturnType<typeof setTimeout> | undefined
    const adapter = await Promise.race([
      gpu.requestAdapter(),
      new Promise<null>(resolve => { timer = setTimeout(() => resolve(null), ADAPTER_TIMEOUT_MS) }),
    ]).finally(() => clearTimeout(timer))
    return adapterSupportsModel(adapter)
  } catch {
    return false
  }
}

function getSession(provider: Provider, allowDownload: boolean): Promise<Ort.InferenceSession> {
  let session = sessions.get(provider)
  if (!session) {
    session = (async () => {
      const [ort, bytes] = await Promise.all([loadOrt(), getModelBytes(allowDownload)])
      post({ type: 'progress', phase: 'prepare', loaded: 0, total: 0 })
      const started = performance.now()
      const created = await ort.InferenceSession.create(bytes, {
        executionProviders: [provider],
        graphOptimizationLevel: 'all',
        logSeverityLevel: 3,
      })
      post({ type: 'timing', name: `session-${provider}`, ms: performance.now() - started })
      return created
    })()
    sessions.set(provider, session)
    session.catch(() => sessions.delete(provider))
  }
  return session
}

async function releaseSession(provider: Provider) {
  const session = sessions.get(provider)
  sessions.delete(provider)
  try {
    await (await session)?.release()
  } catch {
    // Already gone.
  }
}

async function infer(session: Ort.InferenceSession, ort: OrtModule, input: Float32Array) {
  const size = MODEL.inputSize
  const tensor = new ort.Tensor('float32', input, [1, 3, size, size])
  const outputs = await session.run({ [session.inputNames[0]]: tensor })
  const output = outputs[session.outputNames[0]]
  const data = output.data as Float32Array
  const copy = new Float32Array(data)
  for (const value of Object.values(outputs)) value.dispose?.()
  tensor.dispose?.()
  return copy
}

function modelInput(bitmap: ImageBitmap): Float32Array {
  const size = MODEL.inputSize
  const canvas = new OffscreenCanvas(size, size)
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) throw new BgRemoveError('failed', '2D canvas is not available in this browser.')
  // Transparent areas of PNGs are shown to the model as white.
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, size, size)
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(bitmap, 0, 0, size, size)
  return rgbaToTensor(ctx.getImageData(0, 0, size, size).data, size)
}

async function compose(bitmap: ImageBitmap, alpha: Uint8ClampedArray): Promise<Blob> {
  const size = MODEL.inputSize
  const mask = new OffscreenCanvas(size, size)
  const maskCtx = mask.getContext('2d')
  const { width, height } = bitmap
  const out = new OffscreenCanvas(width, height)
  const ctx = out.getContext('2d')
  if (!maskCtx || !ctx) throw new BgRemoveError('failed', '2D canvas is not available in this browser.')

  const maskImage = maskCtx.createImageData(size, size)
  for (let i = 0; i < alpha.length; i++) maskImage.data[i * 4 + 3] = alpha[i]
  maskCtx.putImageData(maskImage, 0, 0)

  ctx.drawImage(bitmap, 0, 0)
  ctx.globalCompositeOperation = 'destination-in'
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(mask, 0, 0, width, height)
  return out.convertToBlob({ type: 'image/png' })
}

async function removeBackground(request: Extract<WorkerRequest, { type: 'remove' }>) {
  const { bitmap, allowDownload, preferCpu } = request
  try {
    // The runtime and the model download in parallel (see getSession).
    const ortReady = loadOrt()
    ortReady.catch(() => undefined)
    const useGpu = !preferCpu && (await webGpuUsable())
    let provider: Provider = useGpu ? 'webgpu' : 'wasm'
    let fellBack = false
    let session: Ort.InferenceSession
    try {
      session = await getSession(provider, allowDownload)
    } catch (error) {
      if (provider !== 'webgpu' || error instanceof BgRemoveError) throw error
      // WebGPU session creation failed: use the CPU instead.
      provider = 'wasm'
      fellBack = true
      session = await getSession(provider, allowDownload)
    }

    const ort = await ortReady
    const input = modelInput(bitmap)
    post({ type: 'progress', phase: 'process', loaded: 0, total: 0 })
    let started = performance.now()
    let logits = await infer(session, ort, input)
    post({ type: 'timing', name: `inference-${provider}`, ms: performance.now() - started })
    let stats = maskStats(logits)

    if (provider === 'webgpu' && isNearlyEmpty(stats)) {
      // Known WebGPU failure mode: a nearly blank mask without an error. Retry once on CPU.
      post({ type: 'progress', phase: 'retry-cpu', loaded: 0, total: 0 })
      void releaseSession('webgpu')
      provider = 'wasm'
      fellBack = true
      session = await getSession(provider, allowDownload)
      started = performance.now()
      logits = await infer(session, ort, input)
      post({ type: 'timing', name: `inference-${provider}`, ms: performance.now() - started })
      stats = maskStats(logits)
    }

    started = performance.now()
    const blob = await compose(bitmap, logitsToAlpha(logits))
    post({ type: 'timing', name: 'compose', ms: performance.now() - started })
    post({
      type: 'done',
      blob,
      width: bitmap.width,
      height: bitmap.height,
      provider,
      fellBack,
      emptyResult: isNearlyEmpty(stats),
      threads: provider === 'wasm' ? ort.env.wasm.numThreads ?? 1 : 0,
    })
  } catch (error) {
    if (error instanceof BgRemoveError && error.code === 'cancelled') return
    let code = classifyError(error)
    if (code === 'network' && !navigator.onLine) code = 'offline'
    const detail = error instanceof Error ? `${error.name}: ${error.message}` : String(error)
    post({ type: 'error', code, message: error instanceof BgRemoveError && error.code === code ? error.message : undefined, detail })
  } finally {
    bitmap.close()
  }
}

self.onmessage = (event: MessageEvent<WorkerRequest>) => {
  const request = event.data
  if (request.type === 'check-cache') {
    isModelCached().then(cached => post({ type: 'cache-status', cached }), () => post({ type: 'cache-status', cached: false }))
  } else if (request.type === 'remove') {
    void removeBackground(request)
  }
}
