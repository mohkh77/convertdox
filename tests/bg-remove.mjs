// Unit tests for Background Remover's core logic. Run with node --test tests/bg-remove.mjs on Node 24.
// None of these download the real model.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import {
  BgRemoveError,
  MAX_FILE_BYTES,
  MODEL,
  MODEL_URL,
  ORT_BASE_PATH,
  ORT_VERSION,
  adapterSupportsModel,
  canUseOnnxWebGpu,
  checkImageFile,
  classifyError,
  downloadVerified,
  hasTooLittleMemory,
  isNearlyEmpty,
  isPhoneOrTablet,
  logitsToAlpha,
  maskStats,
  readImageHeader,
  rgbaToTensor,
  runWithCpuFallback,
} from '../src/lib/bg-remove/core.ts'

const UA = {
  macChrome: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36',
  headless: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/159.0.0.0 Safari/537.36',
  winEdge: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36 Edg/159.0.0.0',
  macSafari: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.3 Safari/605.1.15',
  firefox: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:146.0) Gecko/20100101 Firefox/146.0',
  iphone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1',
  iphoneChrome: 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/159.0 Mobile/15E148 Safari/604.1',
  ipad: 'Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
  androidPhone: 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Mobile Safari/537.36',
  androidTablet: 'Mozilla/5.0 (Linux; Android 15; SM-X910) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36',
}

test('model is pinned to the exact BiRefNet Lite FP16 revision, size and hash', () => {
  assert.equal(MODEL.repo, 'studioludens/birefnet-lite-512')
  assert.equal(MODEL.revision, '4a3c40c36c94093cc1e724d9ea428b8fa4b57dc7')
  assert.equal(MODEL.bytes, 98_484_532)
  assert.match(MODEL.sha256, /^[0-9a-f]{64}$/)
  assert.equal(MODEL_URL, 'https://huggingface.co/studioludens/birefnet-lite-512/resolve/4a3c40c36c94093cc1e724d9ea428b8fa4b57dc7/onnx/model_fp16.onnx')
})

test('ONNX Runtime is pinned to 1.31.1 and served from our own site', () => {
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url)))
  const ort = JSON.parse(readFileSync(new URL('../node_modules/onnxruntime-web/package.json', import.meta.url)))
  assert.equal(pkg.dependencies['onnxruntime-web'], '1.31.1')
  assert.equal(ort.version, '1.31.1')
  assert.equal(ORT_VERSION, ort.version)
  assert.equal(ORT_BASE_PATH, '/ort/1.31.1/')
  assert.equal(pkg.dependencies['@imgly/background-removal'], undefined)
})

test('phones and tablets are detected, computers are not', () => {
  for (const ua of [UA.iphone, UA.iphoneChrome, UA.ipad, UA.androidPhone, UA.androidTablet]) {
    assert.equal(isPhoneOrTablet({ userAgent: ua, maxTouchPoints: 5 }), true, ua)
  }
  // iPadOS sends a desktop Safari user agent but reports touch points.
  assert.equal(isPhoneOrTablet({ userAgent: UA.macSafari, maxTouchPoints: 5 }), true)
  assert.equal(isPhoneOrTablet({ userAgent: UA.macSafari, maxTouchPoints: 0 }), false)
  assert.equal(isPhoneOrTablet({ userAgent: UA.macChrome, maxTouchPoints: 0 }), false)
  assert.equal(isPhoneOrTablet({ userAgent: UA.winEdge, maxTouchPoints: 10 }), false, 'touch-screen laptop')
  assert.equal(isPhoneOrTablet({ userAgent: UA.winEdge, uaDataMobile: true }), true)
  assert.equal(isPhoneOrTablet({ userAgent: UA.winEdge, touchOnly: true }), true, 'tablet with only a touch screen')
})

test('WebGPU is only used on Chromium with a real adapter that supports shader-f16', () => {
  assert.equal(canUseOnnxWebGpu(UA.macChrome, true), true)
  assert.equal(canUseOnnxWebGpu(UA.headless, true), true)
  assert.equal(canUseOnnxWebGpu(UA.winEdge, true), true)
  assert.equal(canUseOnnxWebGpu(UA.macChrome, false), false)
  assert.equal(canUseOnnxWebGpu(UA.macSafari, true), false)
  assert.equal(canUseOnnxWebGpu(UA.firefox, true), false)
  assert.equal(canUseOnnxWebGpu(UA.iphoneChrome, true), false)

  const features = (...names) => ({ has: f => names.includes(f) })
  assert.equal(adapterSupportsModel(null), false)
  assert.equal(adapterSupportsModel({ features: features() }), false)
  assert.equal(adapterSupportsModel({ features: features('shader-f16'), isFallbackAdapter: true }), false)
  assert.equal(adapterSupportsModel({ features: features('shader-f16'), info: { isFallbackAdapter: true } }), false)
  assert.equal(adapterSupportsModel({ features: features('shader-f16') }), true)
})

test('low memory is only reported when the browser says so', () => {
  assert.equal(hasTooLittleMemory(undefined), false)
  assert.equal(hasTooLittleMemory(2), true)
  assert.equal(hasTooLittleMemory(0.5), true)
  assert.equal(hasTooLittleMemory(4), false)
  assert.equal(hasTooLittleMemory(8), false)
})

function png(width, height) {
  const b = Buffer.alloc(33)
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(b, 0)
  b.writeUInt32BE(13, 8); b.write('IHDR', 12, 'ascii'); b.writeUInt32BE(width, 16); b.writeUInt32BE(height, 20)
  return new Uint8Array(b)
}
function jpeg(width, height) {
  // SOI, APP0 (16 bytes), SOF0
  const app0 = [0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01, 0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00]
  const sof = [0xff, 0xc0, 0x00, 0x11, 0x08, height >> 8, height & 255, width >> 8, width & 255, 0x03, 1, 0x22, 0, 2, 0x11, 1, 3, 0x11, 1]
  return new Uint8Array([0xff, 0xd8, ...app0, ...sof])
}
function webpVp8x(width, height) {
  const b = Buffer.alloc(30)
  b.write('RIFF', 0, 'ascii'); b.write('WEBP', 8, 'ascii'); b.write('VP8X', 12, 'ascii')
  b.writeUIntLE(width - 1, 24, 3); b.writeUIntLE(height - 1, 27, 3)
  return new Uint8Array(b)
}
function webpVp8l(width, height) {
  const b = Buffer.alloc(25)
  b.write('RIFF', 0, 'ascii'); b.write('WEBP', 8, 'ascii'); b.write('VP8L', 12, 'ascii'); b[20] = 0x2f
  const bits = (width - 1) | ((height - 1) << 14)
  b.writeUInt32LE(bits >>> 0, 21)
  return new Uint8Array(b)
}

test('image headers give the format and size before decoding', () => {
  assert.deepEqual(readImageHeader(png(640, 480)), { format: 'png', width: 640, height: 480 })
  assert.deepEqual(readImageHeader(jpeg(4000, 3000)), { format: 'jpeg', width: 4000, height: 3000 })
  assert.deepEqual(readImageHeader(webpVp8x(1200, 800)), { format: 'webp', width: 1200, height: 800 })
  assert.deepEqual(readImageHeader(webpVp8l(300, 200)), { format: 'webp', width: 300, height: 200 })
  assert.deepEqual(readImageHeader(new Uint8Array(Buffer.from('GIF89a\x10\x00\x20\x00', 'latin1'))), { format: 'gif', width: 16, height: 32 })
  assert.equal(readImageHeader(new Uint8Array(Buffer.from('not an image'))), null)
  assert.equal(readImageHeader(new Uint8Array(Buffer.from('%PDF-1.7'))), null)
})

test('very large and unreadable photos are refused before decoding', () => {
  const code = fn => { try { fn(); return 'ok' } catch (e) { assert.ok(e instanceof BgRemoveError); return e.code } }
  assert.equal(code(() => checkImageFile(1_000_000, readImageHeader(jpeg(4000, 3000)))), 'ok', '12 MP is fine')
  assert.equal(code(() => checkImageFile(1_000_000, readImageHeader(png(8000, 6000)))), 'too-large', '48 MP')
  assert.equal(code(() => checkImageFile(1_000_000, readImageHeader(png(13000, 100)))), 'too-large', 'very long side')
  assert.equal(code(() => checkImageFile(MAX_FILE_BYTES + 1, readImageHeader(png(10, 10)))), 'too-large', 'over 50 MB')
  assert.equal(code(() => checkImageFile(100, readImageHeader(new Uint8Array(Buffer.from('hello'))))), 'unsupported-image')
  assert.equal(code(() => checkImageFile(100, readImageHeader(png(0, 10)))), 'unsupported-image')
})

test('pixels are normalised like the benchmark (ImageNet mean and std, NCHW)', () => {
  const rgba = new Uint8ClampedArray([255, 0, 128, 255, 0, 255, 0, 255, 0, 0, 0, 255, 255, 255, 255, 255])
  const t = rgbaToTensor(rgba, 2)
  assert.equal(t.length, 12)
  const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-5, `${a} ≈ ${b}`)
  close(t[0], (1 - 0.485) / 0.229) // R of pixel 0
  close(t[4 + 0], (0 - 0.456) / 0.224) // G of pixel 0
  close(t[8 + 0], (128 / 255 - 0.406) / 0.225) // B of pixel 0
  close(t[4 + 1], (1 - 0.456) / 0.224) // G of pixel 1
})

test('nearly empty WebGPU masks are detected, real masks are not', () => {
  const size = 512 * 512
  // The failure seen with ONNX Runtime Web 1.21 WebGPU: every pixel under ~13% opacity.
  const faint = new Float32Array(size).fill(-2)
  assert.equal(isNearlyEmpty(maskStats(faint)), true)
  assert.ok(Math.max(...logitsToAlpha(faint.subarray(0, 10))) <= 34)

  const withNaN = new Float32Array(size).fill(5); withNaN[100] = NaN
  assert.equal(isNearlyEmpty(maskStats(withNaN)), true)

  const subject = new Float32Array(size).fill(-8)
  subject.fill(8, 0, Math.round(size * 0.15)) // 15% foreground, like the glass photo
  assert.equal(isNearlyEmpty(maskStats(subject)), false)

  const tiny = new Float32Array(size).fill(-8)
  tiny.fill(8, 0, Math.round(size * 0.004))
  assert.equal(isNearlyEmpty(maskStats(tiny)), true, 'under 0.5% counts as empty')
  tiny.fill(8, 0, Math.round(size * 0.01))
  assert.equal(isNearlyEmpty(maskStats(tiny)), false)

  const full = new Float32Array(size).fill(8) // close-up subject filling the frame
  assert.equal(isNearlyEmpty(maskStats(full)), false)
  assert.deepEqual([...logitsToAlpha([0, 100, -100, NaN])], [128, 255, 0, 0])
})

function source(bytes) {
  return { url: 'https://example.test/model.onnx', bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') }
}
function streamFetch(chunks, { status = 200, failAfter } = {}) {
  return async () => new Response(new ReadableStream({
    start(controller) {
      chunks.forEach((c, i) => {
        if (failAfter === i) controller.error(new TypeError('network error'))
        else if (failAfter === undefined || i < failAfter) controller.enqueue(c)
      })
      if (failAfter === undefined) controller.close()
    },
  }), { status })
}

test('the model is only accepted when its size and SHA-256 match', async () => {
  const bytes = new Uint8Array(1000).map((_, i) => i * 7)
  const chunks = [bytes.slice(0, 300), bytes.slice(300, 700), bytes.slice(700)]
  const progress = []
  const out = await downloadVerified(source(bytes), streamFetch(chunks), (loaded, total) => progress.push([loaded, total]))
  assert.deepEqual([...out], [...bytes])
  assert.deepEqual(progress, [[0, 1000], [300, 1000], [700, 1000], [1000, 1000]])

  const codeOf = async promise => { try { await promise; return 'ok' } catch (e) { return e.code } }
  const wrongHash = { ...source(bytes), sha256: '0'.repeat(64) }
  assert.equal(await codeOf(downloadVerified(wrongHash, streamFetch(chunks), () => {})), 'integrity')
  assert.equal(await codeOf(downloadVerified(source(bytes), streamFetch(chunks.slice(0, 2)), () => {})), 'integrity', 'too short')
  assert.equal(await codeOf(downloadVerified(source(bytes.slice(0, 900)), streamFetch(chunks), () => {})), 'integrity', 'too long')
  assert.equal(await codeOf(downloadVerified(source(bytes), streamFetch(chunks, { failAfter: 2 }), () => {})), 'network', 'connection lost')
  assert.equal(await codeOf(downloadVerified(source(bytes), streamFetch(chunks, { status: 404 }), () => {})), 'network')
  assert.equal(await codeOf(downloadVerified(source(bytes), async () => { throw new TypeError('Failed to fetch') }, () => {})), 'network')
})

test('errors map to clear user messages', () => {
  assert.equal(classifyError(new BgRemoveError('integrity')), 'integrity')
  assert.equal(classifyError(new RangeError('Array buffer allocation failed')), 'low-memory')
  assert.equal(classifyError(new Error('failed to allocate a buffer of size 123')), 'low-memory')
  assert.equal(classifyError(new TypeError('Failed to fetch dynamically imported module: /ort/1.31.1/ort.webgpu.min.mjs')), 'network')
  assert.equal(classifyError(new DOMException('The source image could not be decoded.', 'InvalidStateError')), 'unsupported-image')
  assert.equal(classifyError(new DOMException('aborted', 'AbortError')), 'cancelled')
  assert.equal(classifyError(new Error('something odd')), 'failed')
})

// WebGPU -> CPU fallback (used by src/lib/bg-remove/worker.ts). The worker passes a runOn()
// that creates the session and calls session.run() for the given provider.
const SIZE = 512 * 512
const goodMask = () => { const m = new Float32Array(SIZE).fill(-8); m.fill(8, 0, SIZE / 4); return m }
function fakeProviders(behaviour) {
  const calls = []
  const released = []
  return {
    calls, released,
    runOn: async provider => {
      calls.push(provider)
      const b = behaviour[provider]
      if (b instanceof Error) throw b
      return b()
    },
    hooks: { releaseGpu: () => { released.push('webgpu') }, onRetry: (reason, error) => calls.push(`retry:${reason}${error ? ':' + error.message : ''}`) },
  }
}

test('WebGPU run throws (shader error, lost device, out of memory): release it and retry once on CPU', async () => {
  for (const message of ['WebGPU validation error: shader compilation failed', 'GPUDevice was lost', 'Out of memory allocating GPU buffer']) {
    const f = fakeProviders({ webgpu: new Error(message), wasm: goodMask })
    const run = await runWithCpuFallback('webgpu', f.runOn, f.hooks)
    assert.equal(run.provider, 'wasm')
    assert.equal(run.fellBack, true, 'the page stores this so the browser uses CPU next time')
    assert.equal(isNearlyEmpty(run.stats), false)
    assert.deepEqual(f.calls, ['webgpu', `retry:error:${message}`, 'wasm'])
    assert.deepEqual(f.released, ['webgpu'])
  }
})

test('WebGPU and CPU both fail: the CPU error is shown as the normal error', async () => {
  const f = fakeProviders({ webgpu: new Error('GPUDevice was lost'), wasm: new RangeError('Array buffer allocation failed') })
  await assert.rejects(runWithCpuFallback('webgpu', f.runOn, f.hooks), error => {
    assert.equal(classifyError(error), 'low-memory')
    return true
  })
  assert.deepEqual(f.calls, ['webgpu', 'retry:error:GPUDevice was lost', 'wasm'], 'only one CPU retry')
  const g = fakeProviders({ webgpu: new Error('shader error'), wasm: new Error('wasm abort') })
  await assert.rejects(runWithCpuFallback('webgpu', g.runOn, g.hooks), /wasm abort/)
})

test('a nearly empty WebGPU mask is retried once on CPU; good WebGPU results are kept', async () => {
  const empty = fakeProviders({ webgpu: () => new Float32Array(SIZE).fill(-2), wasm: goodMask })
  const run = await runWithCpuFallback('webgpu', empty.runOn, empty.hooks)
  assert.equal(run.provider, 'wasm')
  assert.equal(run.fellBack, true)
  assert.deepEqual(empty.calls, ['webgpu', 'retry:empty', 'wasm'])

  const ok = fakeProviders({ webgpu: goodMask, wasm: new Error('must not run') })
  const kept = await runWithCpuFallback('webgpu', ok.runOn, ok.hooks)
  assert.equal(kept.provider, 'webgpu')
  assert.equal(kept.fellBack, false)
  assert.deepEqual(ok.released, [])
})

test('download and offline errors are not retried on CPU, and CPU-only runs are not retried', async () => {
  const f = fakeProviders({ webgpu: new BgRemoveError('offline'), wasm: goodMask })
  await assert.rejects(runWithCpuFallback('webgpu', f.runOn, f.hooks), e => e.code === 'offline')
  assert.deepEqual(f.calls, ['webgpu'])

  const cpu = fakeProviders({ webgpu: goodMask, wasm: new Error('wasm abort') })
  await assert.rejects(runWithCpuFallback('wasm', cpu.runOn, cpu.hooks), /wasm abort/)
  assert.deepEqual(cpu.calls, ['wasm'])
})

test('a WebGPU session that cannot be released does not stop the CPU retry', async () => {
  const f = fakeProviders({ webgpu: new Error('GPUDevice was lost'), wasm: goodMask })
  const run = await runWithCpuFallback('webgpu', f.runOn, { releaseGpu: async () => { throw new Error('already destroyed') } })
  assert.equal(run.provider, 'wasm')
})
