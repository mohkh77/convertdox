/**
 * Background Remover core: model description, limits and pure helpers.
 *
 * This file has no imports and no DOM dependencies so Node can run its unit tests
 * directly (tests/bg-remove.mjs). The worker and the page both use it.
 *
 * canUseOnnxWebGpu() and the WebGPU adapter rules in pickWebGpu() are adapted from
 * BG0 (https://github.com/opencoredev/bg0, packages/browser/src/runtime.ts and
 * models.ts at commit fa4d37b7e9aede9ed71c36fc5e66af1fba81b1c5). BG0 is licensed
 * under the Apache License, Version 2.0; see /third-party-notices. Modified by
 * ConvertDox: reduced to the BiRefNet Lite model and reorganised.
 */

/** BiRefNet Lite 512, FP16 ONNX export (MIT). Pinned to an exact revision. */
export const MODEL = {
  name: 'BiRefNet Lite 512 (FP16)',
  repo: 'studioludens/birefnet-lite-512',
  revision: '4a3c40c36c94093cc1e724d9ea428b8fa4b57dc7',
  file: 'onnx/model_fp16.onnx',
  bytes: 98_484_532,
  sha256: 'eff9216bb2f9d3f023d9c2b7196845a7485739ab1f231593633e4d2344ffc516',
  inputSize: 512,
} as const

export const MODEL_URL = `https://huggingface.co/${MODEL.repo}/resolve/${MODEL.revision}/${MODEL.file}`

/** Cache Storage bucket for the verified model. Bump the suffix to drop old entries. */
export const MODEL_CACHE = 'convertdox-bg-remove-model-v1'

/** ONNX Runtime Web files are copied here by scripts/copy-ort-runtime.js. */
export const ORT_VERSION = '1.31.1'
export const ORT_BASE_PATH = `/ort/${ORT_VERSION}/`
export const ORT_ENTRY = 'ort.webgpu.min.mjs'
export const ORT_WASM = 'ort-wasm-simd-threaded.asyncify.wasm'

/** Upload limits. Larger photos are refused before they are decoded. */
export const MAX_FILE_BYTES = 50 * 1024 * 1024
export const MAX_PIXELS = 40_000_000
export const MAX_SIDE = 12_000

/** Browsers that report less than this (GB) are refused before downloading. */
export const MIN_DEVICE_MEMORY_GB = 4

export const PHONE_MESSAGE =
  "Background Remover needs a computer for now. We're working on a phone version."

export type ErrorCode =
  | 'offline'
  | 'network'
  | 'integrity'
  | 'low-memory'
  | 'unsupported-image'
  | 'too-large'
  | 'cancelled'
  | 'failed'

export const ERROR_MESSAGES: Record<ErrorCode, string> = {
  offline:
    "You're offline. Connect to the internet to download the background removal model, then try again. After the first download it also works offline.",
  network:
    "The model couldn't be downloaded. Check your internet connection and try again.",
  integrity:
    "The model download was incomplete or damaged, so it wasn't used. Please try again.",
  'low-memory':
    "Your device doesn't have enough free memory to remove this background. Close other tabs or apps and try again, or use a computer with more memory.",
  'unsupported-image':
    "This photo can't be opened. Use a JPG, PNG or WebP image.",
  'too-large': `This photo is too large. Use an image under ${MAX_FILE_BYTES / 1024 / 1024} MB and ${MAX_PIXELS / 1_000_000} megapixels (at most ${MAX_SIDE.toLocaleString('en-US')} pixels on a side).`,
  cancelled: 'Cancelled.',
  failed: "Something went wrong while removing the background. Please try again.",
}

export class BgRemoveError extends Error {
  readonly code: ErrorCode
  constructor(code: ErrorCode, message = ERROR_MESSAGES[code], options?: { cause?: unknown }) {
    super(message, options)
    this.name = 'BgRemoveError'
    this.code = code
  }
}

/** Map any thrown value to one of the user-facing error codes. */
export function classifyError(error: unknown): ErrorCode {
  if (error instanceof BgRemoveError) return error.code
  if (error && typeof error === 'object' && 'code' in error) {
    const code = (error as { code: unknown }).code
    if (typeof code === 'string' && code in ERROR_MESSAGES) return code as ErrorCode
  }
  const name = error instanceof Error ? error.name : ''
  const text = error instanceof Error ? `${error.name}: ${error.message}` : String(error)
  if (name === 'AbortError') return 'cancelled'
  if (
    name === 'QuotaExceededError' ||
    /out of memory|allocation failed|failed to allocate|cannot allocate|could not allocate|memory access out of bounds|bad_alloc|Maximum call stack|Invalid array length/i.test(text)
  ) {
    return 'low-memory'
  }
  if (/failed to fetch|networkerror|network error|load failed|dynamically imported module|ERR_INTERNET|ERR_NETWORK/i.test(text)) {
    return 'network'
  }
  if (/decode|InvalidStateError|source image|could not be decoded|unsupported image/i.test(text)) {
    return 'unsupported-image'
  }
  return 'failed'
}

// ---------------------------------------------------------------------------
// Device checks
// ---------------------------------------------------------------------------

export interface DeviceInfo {
  userAgent: string
  maxTouchPoints?: number
  /** navigator.userAgentData.mobile, where the browser exposes it. */
  uaDataMobile?: boolean
  /** True when the primary pointer is coarse and no fine pointer is present. */
  touchOnly?: boolean
}

const PHONE_OR_TABLET_UA =
  /\b(?:iPhone|iPad|iPod|Android|Mobile|Silk|Kindle|KFAPWI|PlayBook|BlackBerry|BB10|Opera Mini|IEMobile|Windows Phone)\b/i

/** Phones and tablets, including iPads that send a desktop Safari user agent. */
export function isPhoneOrTablet(device: DeviceInfo): boolean {
  if (device.uaDataMobile) return true
  if (PHONE_OR_TABLET_UA.test(device.userAgent)) return true
  if (/\bMacintosh\b/i.test(device.userAgent) && (device.maxTouchPoints ?? 0) > 1) return true
  return Boolean(device.touchOnly)
}

/** deviceMemory is coarse and Chromium-only. Missing means unknown, which is allowed. */
export function hasTooLittleMemory(deviceMemoryGb: number | undefined): boolean {
  return typeof deviceMemoryGb === 'number' && deviceMemoryGb > 0 && deviceMemoryGb < MIN_DEVICE_MEMORY_GB
}

// From BG0 runtime.ts: the WebGPU API being present does not mean ONNX Runtime
// supports that browser's implementation, so keep GPU inference on Chromium.
const IOS_DEVICE = /\b(?:iPhone|iPad|iPod)\b/i
const SUPPORTED_CHROMIUM = /\b(?:HeadlessChrome|Chrome|Chromium|Edg|OPR|SamsungBrowser)\/\d+/i

export function canUseOnnxWebGpu(userAgent: string, hasNavigatorGpu: boolean): boolean {
  return hasNavigatorGpu && !IOS_DEVICE.test(userAgent) && SUPPORTED_CHROMIUM.test(userAgent)
}

export interface AdapterLike {
  features: { has: (feature: string) => boolean }
  isFallbackAdapter?: boolean
  info?: { isFallbackAdapter?: boolean }
}

/** From BG0 models.ts: only a real (non-fallback) adapter with shader-f16 runs the FP16 model. */
export function adapterSupportsModel(adapter: AdapterLike | null | undefined): boolean {
  if (!adapter) return false
  if (adapter.isFallbackAdapter || adapter.info?.isFallbackAdapter) return false
  return adapter.features.has('shader-f16')
}

/** A GPU process that never answers must not hold up the CPU fallback (BG0). */
export const ADAPTER_TIMEOUT_MS = 5_000

// ---------------------------------------------------------------------------
// Image header checks (run before decoding so a huge photo can't exhaust memory)
// ---------------------------------------------------------------------------

export type ImageFormat = 'png' | 'jpeg' | 'webp' | 'gif' | 'bmp' | 'avif' | 'heic'

export interface ImageHeader {
  format: ImageFormat
  width?: number
  height?: number
}

function ascii(bytes: Uint8Array, start: number, length: number): string {
  let s = ''
  for (let i = start; i < start + length && i < bytes.length; i++) s += String.fromCharCode(bytes[i])
  return s
}

/** Reads the format and, for common formats, the pixel size from the first bytes of a file. */
export function readImageHeader(bytes: Uint8Array): ImageHeader | null {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const at = (i: number) => (i < bytes.length ? bytes[i] : -1)

  // PNG: signature then IHDR
  if (at(0) === 0x89 && ascii(bytes, 1, 3) === 'PNG') {
    if (bytes.length >= 24 && ascii(bytes, 12, 4) === 'IHDR') {
      return { format: 'png', width: view.getUint32(16), height: view.getUint32(20) }
    }
    return { format: 'png' }
  }

  // JPEG: scan markers until a start-of-frame segment
  if (at(0) === 0xff && at(1) === 0xd8) {
    let i = 2
    while (i + 9 < bytes.length) {
      if (bytes[i] !== 0xff) { i++; continue }
      const marker = bytes[i + 1]
      if (marker === 0xff) { i++; continue }
      if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) { i += 2; continue }
      const length = view.getUint16(i + 2)
      const isSof = marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc
      if (isSof) return { format: 'jpeg', height: view.getUint16(i + 5), width: view.getUint16(i + 7) }
      i += 2 + length
    }
    return { format: 'jpeg' }
  }

  // WebP: RIFF....WEBP then VP8 / VP8L / VP8X
  if (ascii(bytes, 0, 4) === 'RIFF' && ascii(bytes, 8, 4) === 'WEBP') {
    const chunk = ascii(bytes, 12, 4)
    if (chunk === 'VP8X' && bytes.length >= 30) {
      const w = 1 + (bytes[24] | (bytes[25] << 8) | (bytes[26] << 16))
      const h = 1 + (bytes[27] | (bytes[28] << 8) | (bytes[29] << 16))
      return { format: 'webp', width: w, height: h }
    }
    if (chunk === 'VP8L' && bytes.length >= 25) {
      const b = bytes
      const w = 1 + (b[21] | ((b[22] & 0x3f) << 8))
      const h = 1 + ((b[22] >> 6) | (b[23] << 2) | ((b[24] & 0x0f) << 10))
      return { format: 'webp', width: w, height: h }
    }
    if (chunk === 'VP8 ' && bytes.length >= 30) {
      return { format: 'webp', width: view.getUint16(26, true) & 0x3fff, height: view.getUint16(28, true) & 0x3fff }
    }
    return { format: 'webp' }
  }

  if (ascii(bytes, 0, 4) === 'GIF8' && bytes.length >= 10) {
    return { format: 'gif', width: view.getUint16(6, true), height: view.getUint16(8, true) }
  }
  if (ascii(bytes, 0, 2) === 'BM' && bytes.length >= 26) {
    return { format: 'bmp', width: Math.abs(view.getInt32(18, true)), height: Math.abs(view.getInt32(22, true)) }
  }
  if (ascii(bytes, 4, 4) === 'ftyp') {
    const brand = ascii(bytes, 8, 4)
    if (brand === 'avif' || brand === 'avis') return { format: 'avif' }
    if (/^(heic|heix|heim|heis|mif1|msf1|hevc|hevx)$/.test(brand)) return { format: 'heic' }
  }
  return null
}

/** Throws a BgRemoveError if a file is clearly not an image or is too large to process. */
export function checkImageFile(size: number, header: ImageHeader | null): void {
  if (size > MAX_FILE_BYTES) throw new BgRemoveError('too-large')
  if (!header) throw new BgRemoveError('unsupported-image')
  if (header.width !== undefined && header.height !== undefined) checkImageSize(header.width, header.height)
}

/** Throws a BgRemoveError if decoded dimensions are empty or too large. */
export function checkImageSize(width: number, height: number): void {
  if (!(width > 0 && height > 0)) throw new BgRemoveError('unsupported-image')
  if (width > MAX_SIDE || height > MAX_SIDE || width * height > MAX_PIXELS) throw new BgRemoveError('too-large')
}

// ---------------------------------------------------------------------------
// Tensor helpers (same preprocessing as the ~/conductor/bg-test benchmark)
// ---------------------------------------------------------------------------

const MEAN = [0.485, 0.456, 0.406]
const STD = [0.229, 0.224, 0.225]

/** RGBA pixels (size x size) to a normalised float32 NCHW tensor buffer. */
export function rgbaToTensor(pixels: Uint8ClampedArray | Uint8Array, size: number): Float32Array {
  const plane = size * size
  const out = new Float32Array(3 * plane)
  for (let i = 0; i < plane; i++) {
    out[i] = (pixels[i * 4] / 255 - MEAN[0]) / STD[0]
    out[plane + i] = (pixels[i * 4 + 1] / 255 - MEAN[1]) / STD[1]
    out[2 * plane + i] = (pixels[i * 4 + 2] / 255 - MEAN[2]) / STD[2]
  }
  return out
}

/** Model logits to 0..255 alpha values. NaN becomes 0. */
export function logitsToAlpha(logits: ArrayLike<number>): Uint8ClampedArray {
  const out = new Uint8ClampedArray(logits.length)
  for (let i = 0; i < logits.length; i++) {
    const v = logits[i]
    out[i] = Number.isNaN(v) ? 0 : Math.round(255 / (1 + Math.exp(-v)))
  }
  return out
}

export interface MaskStats {
  /** Share of pixels at 50% opacity or more. */
  foreground: number
  maxAlpha: number
  hasNaN: boolean
}

export function maskStats(logits: ArrayLike<number>): MaskStats {
  let over = 0
  let max = -Infinity
  let hasNaN = false
  for (let i = 0; i < logits.length; i++) {
    const v = logits[i]
    if (Number.isNaN(v)) { hasNaN = true; continue }
    if (v >= 0) over++ // sigmoid(v) >= 0.5
    if (v > max) max = v
  }
  return {
    foreground: logits.length ? over / logits.length : 0,
    maxAlpha: max === -Infinity ? 0 : 1 / (1 + Math.exp(-max)),
    hasNaN,
  }
}

/**
 * WebGPU can return an almost blank mask without an error (seen with ONNX Runtime
 * Web 1.21: every pixel under ~13% opacity). Treat a mask as nearly empty when it
 * contains NaN or less than 0.5% of pixels reach 50% opacity.
 */
export const NEARLY_EMPTY_FOREGROUND = 0.005

export function isNearlyEmpty(stats: MaskStats): boolean {
  return stats.hasNaN || stats.foreground < NEARLY_EMPTY_FOREGROUND
}

export type RunProvider = 'webgpu' | 'wasm'

export interface FallbackRun {
  logits: Float32Array
  provider: RunProvider
  fellBack: boolean
  stats: MaskStats
}

/**
 * Runs the model on the chosen provider. On WebGPU, if creating the session or
 * running it throws (shader error, lost device, GPU out of memory) or the mask is
 * nearly empty, the WebGPU session is released and the photo is retried once on
 * the CPU. Our own errors (download, offline, integrity) are not retried, because
 * the CPU would fail the same way. If the CPU also fails, its error is thrown.
 */
export async function runWithCpuFallback(
  provider: RunProvider,
  runOn: (provider: RunProvider) => Promise<Float32Array>,
  hooks: {
    releaseGpu: () => Promise<void> | void
    onRetry?: (reason: 'error' | 'empty', error?: unknown) => void
  },
): Promise<FallbackRun> {
  if (provider === 'webgpu') {
    let reason: 'error' | 'empty'
    let gpuError: unknown
    try {
      const logits = await runOn('webgpu')
      const stats = maskStats(logits)
      if (!isNearlyEmpty(stats)) return { logits, provider: 'webgpu', fellBack: false, stats }
      reason = 'empty'
    } catch (error) {
      if (error instanceof BgRemoveError) throw error
      reason = 'error'
      gpuError = error
    }
    hooks.onRetry?.(reason, gpuError)
    try {
      await hooks.releaseGpu()
    } catch {
      // A lost device may fail to release; the CPU retry does not depend on it.
    }
    const logits = await runOn('wasm')
    return { logits, provider: 'wasm', fellBack: true, stats: maskStats(logits) }
  }
  const logits = await runOn('wasm')
  return { logits, provider: 'wasm', fellBack: false, stats: maskStats(logits) }
}

// ---------------------------------------------------------------------------
// Model download with progress, size and SHA-256 checks
// ---------------------------------------------------------------------------

export interface ModelSource {
  url: string
  bytes: number
  sha256: string
}

export type FetchLike = (url: string, init?: { signal?: AbortSignal }) => Promise<Response>

export function toHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer), b => b.toString(16).padStart(2, '0')).join('')
}

/**
 * Downloads the model, reporting progress, and returns the bytes only if both the
 * size and the SHA-256 match. Network failures become 'network'; a wrong size or
 * hash becomes 'integrity'.
 */
export async function downloadVerified(
  source: ModelSource,
  fetchFn: FetchLike,
  onProgress: (loaded: number, total: number) => void,
  signal?: AbortSignal,
): Promise<Uint8Array<ArrayBuffer>> {
  let response: Response
  try {
    response = await fetchFn(source.url, { signal })
  } catch (error) {
    if (signal?.aborted) throw new BgRemoveError('cancelled')
    throw new BgRemoveError('network', undefined, { cause: error })
  }
  if (!response.ok || !response.body) {
    throw new BgRemoveError('network', `${ERROR_MESSAGES.network} (HTTP ${response.status})`)
  }

  const out = new Uint8Array(new ArrayBuffer(source.bytes))
  const reader = response.body.getReader()
  let loaded = 0
  onProgress(0, source.bytes)
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      if (loaded + value.byteLength > source.bytes) {
        await reader.cancel().catch(() => undefined)
        throw new BgRemoveError('integrity')
      }
      out.set(value, loaded)
      loaded += value.byteLength
      onProgress(loaded, source.bytes)
    }
  } catch (error) {
    if (error instanceof BgRemoveError) throw error
    if (signal?.aborted) throw new BgRemoveError('cancelled')
    throw new BgRemoveError('network', undefined, { cause: error })
  }
  if (loaded !== source.bytes) throw new BgRemoveError('integrity')

  const digest = toHex(await crypto.subtle.digest('SHA-256', out))
  if (digest !== source.sha256) throw new BgRemoveError('integrity')
  return out
}

// ---------------------------------------------------------------------------
// Formatting
// ---------------------------------------------------------------------------

export function formatMB(bytes: number): string {
  return `${(bytes / 1_000_000).toFixed(1)} MB`
}
