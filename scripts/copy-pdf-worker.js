/* eslint-disable @typescript-eslint/no-require-imports */
// Copies what pdf.js loads at run time into public/pdfjs/<version>/ so it is served from our
// own site, not a CDN. Runs on postinstall and before build.
//   pdf.worker.min.mjs  the worker, from the same legacy build that src/lib/pdf-config.ts imports
//   cmaps/              character maps, for text in non-embedded CJK fonts
//   standard_fonts/     the 14 standard PDF fonts, for files that don't embed them
//   wasm/               JPEG 2000 (OpenJPEG), JBIG2 and colour-profile (qcms) decoders,
//                       each with a plain-JS fallback for browsers without WebAssembly
//   iccs/               the CMYK colour profile used for CMYK to RGB conversion
// The QuickJS files in wasm/ are left out: they run JavaScript inside PDFs, which we never enable.
const fs = require('fs')
const path = require('path')

const root = path.join(__dirname, '..')
const pkgDir = path.join(root, 'node_modules/pdfjs-dist')
const { version } = require(path.join(pkgDir, 'package.json'))
const dest = path.join(root, 'public/pdfjs', version)

const worker = path.join(pkgDir, 'legacy/build/pdf.worker.min.mjs')
const dirs = ['cmaps', 'standard_fonts', 'wasm', 'iccs']
const skip = name => /quickjs/i.test(name)

for (const p of [worker, ...dirs.map(d => path.join(pkgDir, d))]) {
  if (!fs.existsSync(p)) {
    console.error(`❌ Missing pdf.js file: ${p}`)
    process.exit(1)
  }
}

fs.rmSync(path.join(root, 'public/pdfjs'), { recursive: true, force: true })
fs.mkdirSync(dest, { recursive: true })
fs.copyFileSync(worker, path.join(dest, 'pdf.worker.min.mjs'))
let count = 1
for (const dir of dirs) {
  fs.mkdirSync(path.join(dest, dir))
  for (const name of fs.readdirSync(path.join(pkgDir, dir))) {
    if (skip(name)) continue
    fs.copyFileSync(path.join(pkgDir, dir, name), path.join(dest, dir, name))
    count++
  }
}
console.log(`✅ pdfjs-dist ${version} (legacy worker, cmaps, standard fonts, wasm, iccs): ${count} files copied to public/pdfjs/${version}/`)
