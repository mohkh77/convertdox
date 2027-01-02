/* eslint-disable @typescript-eslint/no-require-imports */
const sharp = require('sharp')
const path = require('path')
const { TOOL_COUNT } = require('../src/lib/tools.ts')

const svg = `<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg"
    font-family="Helvetica Neue, Arial, sans-serif" font-weight="700" fill="white">
  <rect width="1200" height="630" fill="#0F2A4A"/>
  <rect y="618" width="1200" height="12" fill="#E85D04"/>
  <text x="69" y="121" font-size="64" letter-spacing="-2">Convert<tspan fill="#E85D04">Dox</tspan></text>
  <text x="64" y="293" font-size="129" letter-spacing="-4">${TOOL_COUNT} free file tools</text>
  <text x="71" y="373" font-size="52" font-weight="500">PDF, images, documents, AI and calculators</text>
  <rect x="72" y="454" width="282" height="94" rx="16"/>
  <rect x="380" y="454" width="354" height="94" rx="16"/>
  <rect x="760" y="454" width="368" height="94" rx="16"/>
  <g fill="#0F2A4A" font-size="46" text-anchor="middle">
    <text x="213" y="517">No ads</text>
    <text x="557" y="517">No cookies</text>
    <text x="944" y="517">No sign-up</text>
  </g>
</svg>`

const outPath = path.join(__dirname, '..', 'public', 'og-image-v2.png')

sharp(Buffer.from(svg))
  .png({ compressionLevel: 9 })
  .toFile(outPath)
  .then(info => {
    console.log(path.basename(outPath), info.width + 'x' + info.height, info.size + ' bytes')
  })
  .catch(err => {
    console.error('Error:', err.message)
    process.exit(1)
  })
