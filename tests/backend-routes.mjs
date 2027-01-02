// Run with node --test tests/backend-routes.mjs. Every backend address the website calls must be a route the
// backend (github.com/mohkh77/convertdox-backend) really has, so a typo such as /api/images/merge can't ship
// as a 404. When the backend adds or renames a route, update BACKEND_ROUTES by hand from its src/routes.
import assert from 'node:assert/strict'
import test from 'node:test'
import fs from 'node:fs'
import path from 'node:path'

// Backend routes, as mounted in its src/index.ts (:name marks a path parameter). Taken from the backend's
// fix/merge-specific branch (PR #27), which is main plus /api/pdf/from-png.
const BACKEND_ROUTES = new Set([
  ...['cover-letter', 'email', 'grammar', 'paraphrase', 'resume-improve', 'summarize', 'tone', 'translate'].map(r => `/api/ai/${r}`),
  ...['business-card', 'health', 'invoice', 'letterhead', 'logo-maker', 'purchase-order', 'quote', 'receipt', 'resume'].map(r => `/api/documents/${r}`),
  ...['add-background', 'blur', 'colors', 'compress', 'compress-batch', 'convert', 'convert-batch', 'crop', 'flip', 'grayscale', 'health',
    'heic-to-jpg', 'image-to-ico', 'info', 'merge', 'png-to-ico', 'resize', 'resize-batch', 'rotate', 'strip-exif', 'svg-to-png',
    'watermark', 'webp-to-jpg'].map(r => `/api/image/${r}`),
  ...['health', 'image-to-text', 'pdf-to-text'].map(r => `/api/ocr/${r}`),
  ...['annotate', 'compress', 'delete-pages', 'excel-to-pdf', 'extract-pages', 'extract-text', 'from-excel', 'from-jpg',
    'from-png', // added by backend PR #27
    'from-pptx', 'header-footer', 'health', 'html-to-pdf', 'info', 'merge', 'merge-specific', 'page-numbers', 'ppt-to-pdf', 'protect',
    'reorder-pages', 'rotate', 'sign', 'split', 'to-excel', 'to-jpg', 'to-pdfa', 'to-png', 'to-ppt', 'to-word', 'unlock', 'watermark',
    'word-to-pdf'].map(r => `/api/pdf/${r}`),
  ...['add-pages/:sessionId', 'delete-session/:sessionId', 'info/:sessionId', 'page-image/:sessionId/:pageNumber',
    'process/:sessionId', 'split-ranges/:sessionId', 'upload-session'].map(r => `/api/pdf/editor/${r}`),
  ...['favicon', 'health', 'instagram-square', 'passport-photo', 'qr-reader', 'social-crops'].map(r => `/api/specialty/${r}`),
  ...['health', 'meta-generator', 'pdf-page-count', 'pdf-page-counter', 'word-count-detailed', 'youtube-thumbnail'].map(r => `/api/utility/${r}`),
])

const ROOT = path.resolve(import.meta.dirname, '..')
function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name)
    if (e.isDirectory()) walk(p, out)
    else if (/\.(tsx?|jsx?|mjs)$/.test(e.name)) out.push(p)
  }
  return out
}

const PARAM = /\$\{[^}]+\}/g
// A template such as `${backendUrl}/api/pdf/editor/process/${sessionId}` becomes /api/pdf/editor/process/:param.
const normalize = p => p.replace(PARAM, ':param').replace(/\/+$/, '')

/** Every backend address in the website's source, with where it is. */
function siteCalls() {
  const calls = []
  for (const file of walk(path.join(ROOT, 'src'))) {
    const rel = path.relative(ROOT, file)
    // Comments may name routes without calling them.
    const lines = fs.readFileSync(file, 'utf8').split('\n').map(l => (/^\s*(\/\/|\*|\/\*)/.test(l) ? '' : l))
    const text = lines.join('\n')
    const at = index => `${rel}:${text.slice(0, index).split('\n').length}`

    // Base addresses kept in a variable: const editor = `${base}/api/pdf/editor`
    const prefixes = new Map()
    for (const m of text.matchAll(/const (\w+) = `\$\{\w+\}(\/api\/[^`]*)`/g)) prefixes.set(m[1], { path: m[2], index: m.index })

    for (const m of text.matchAll(/\/api\/[A-Za-z0-9_\-/]*(?:\$\{[^}]+\}[A-Za-z0-9_\-/]*)*/g)) {
      if ([...prefixes.values()].some(p => p.index < m.index && m.index < p.index + p.path.length + 20)) continue
      calls.push({ path: normalize(m[0]), where: at(m.index) })
    }
    for (const [name, prefix] of prefixes) {
      // `${editor}/delete-session/${id}`
      for (const m of text.matchAll(new RegExp(`\`\\$\\{${name}\\}/([^\`]*)\``, 'g'))) {
        if (m[1] !== '${path}') calls.push({ path: normalize(`${prefix.path}/${m[1]}`), where: at(m.index) })
      }
      // A helper that posts to `${editor}/${path}`, called as post('upload-session', ...) or post(`process/${id}`, ...)
      const helper = new RegExp(`function (\\w+)\\(path[^)]*\\)[^{]*\\{[^}]*\`\\$\\{${name}\\}/\\$\\{path\\}\``).exec(text)
      if (helper) {
        for (const m of text.matchAll(new RegExp(`\\b${helper[1]}\\(\\s*[\`'"]([^\`'"]+)[\`'"]`, 'g'))) {
          calls.push({ path: normalize(`${prefix.path}/${m[1]}`), where: at(m.index) })
        }
      }
    }
  }
  return calls
}

const routePattern = route => new RegExp(`^${route.replace(/:\w+/g, '[^/]+')}$`)
const isRoute = p => [...BACKEND_ROUTES].some(route => routePattern(route).test(p))

test('finds the website\'s backend calls', () => {
  const found = new Set(siteCalls().map(c => c.path))
  // A broken extractor must not pass by finding nothing.
  assert.ok(found.size >= 70, `only ${found.size} backend addresses found`)
  for (const expected of ['/api/image/merge', '/api/pdf/merge-specific', '/api/pdf/editor/split-ranges/:param',
    '/api/pdf/editor/page-image/:param/:param', '/api/ai/grammar']) {
    assert.ok(found.has(expected), `${expected} not found among the website's calls`)
  }
})

test('every backend address the website calls is a real route', () => {
  const unknown = siteCalls().filter(c => !isRoute(c.path)).map(c => `${c.where} ${c.path}`)
  assert.deepEqual(unknown, [])
})
