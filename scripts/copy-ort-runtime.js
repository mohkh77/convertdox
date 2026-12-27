/* eslint-disable @typescript-eslint/no-require-imports */
// Copies the ONNX Runtime Web files used by Background Remover into public/ort/<version>/
// so they are served from our own site, not a CDN. Runs on postinstall and before build.
const fs = require('fs')
const path = require('path')

const root = path.join(__dirname, '..')
const pkg = require(path.join(root, 'node_modules/onnxruntime-web/package.json'))
const files = [
  'ort.webgpu.min.mjs',
  'ort-wasm-simd-threaded.asyncify.mjs',
  'ort-wasm-simd-threaded.asyncify.wasm',
]

const src = path.join(root, 'node_modules/onnxruntime-web/dist')
const dest = path.join(root, 'public/ort', pkg.version)
fs.rmSync(path.join(root, 'public/ort'), { recursive: true, force: true })
fs.mkdirSync(dest, { recursive: true })
for (const file of files) {
  const from = path.join(src, file)
  if (!fs.existsSync(from)) {
    console.error(`❌ Missing ONNX Runtime file: ${from}`)
    process.exit(1)
  }
  fs.copyFileSync(from, path.join(dest, file))
}
console.log(`✅ onnxruntime-web ${pkg.version} copied to public/ort/${pkg.version}/`)
