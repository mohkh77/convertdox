import type { ErrorCode } from './core'

export type Provider = 'webgpu' | 'wasm'

export type WorkerRequest =
  | { type: 'check-cache' }
  | { type: 'remove'; bitmap: ImageBitmap; allowDownload: boolean; preferCpu: boolean }

export type Phase = 'download' | 'prepare' | 'process' | 'retry-cpu' | 'retry-cpu-error'

export type WorkerResponse =
  | { type: 'cache-status'; cached: boolean }
  | { type: 'needs-download' }
  | { type: 'progress'; phase: Phase; loaded: number; total: number }
  | { type: 'timing'; name: string; ms: number }
  | {
      type: 'done'
      blob: Blob
      width: number
      height: number
      provider: Provider
      fellBack: boolean
      emptyResult: boolean
      threads: number
    }
  | { type: 'error'; code: ErrorCode; message?: string; detail: string }
