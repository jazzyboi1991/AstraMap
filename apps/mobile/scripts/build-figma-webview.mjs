import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(here, '../../..')
const web = path.join(root, 'prototypes/figma_make/source')
const dist = path.join(web, 'dist')
const output = path.join(here, '../figmaWebBundle.ts')

execFileSync('python3', [path.join(root, 'scripts/build_figma_catalog_data.py')], { cwd: root, stdio: 'inherit' })
execFileSync('pnpm', ['build'], { cwd: web, stdio: 'inherit', env: { ...process.env, FIGMA_PUBLIC_URL: '.' } })
let html = fs.readFileSync(path.join(dist, 'index.html'), 'utf8')
const assetFiles = fs.readdirSync(path.join(dist, 'astramap')).filter(name => name.endsWith('.webp'))
const inlineAssets = Object.fromEntries(assetFiles.map(name => [path.basename(name, '.webp'), `data:image/webp;base64,${fs.readFileSync(path.join(dist, 'astramap', name)).toString('base64')}`]))

html = html.replace(/<link[^>]+rel="preload"[^>]+>/g, '')
html = html.replace(/<link[^>]+rel="icon"[^>]+>/g, '')
html = html.replace(/<script type="module"[^>]+src="([^"]+)"[^>]*><\/script>/, (_match, src) => '<script defer>' + fs.readFileSync(path.join(dist, src.replace(/^\.\//, '')), 'utf8') + '</script>')
html = html.replace(/<link[^>]+rel="stylesheet"[^>]+href="([^"]+)"[^>]*>/, (_match, href) => {
  let css = fs.readFileSync(path.join(dist, href.replace(/^\.\//, '')), 'utf8')
  css = css.replace(/url\(["']?\.?\/?([^)'"\s]+\.woff2)["']?\)/g, (_url, name) => {
    const file = path.join(dist, 'assets', name)
    const mime = name.endsWith('.woff2') ? 'font/woff2' : 'application/octet-stream'
    return `url(data:${mime};base64,${fs.readFileSync(file).toString('base64')})`
  })
  return `<style>${css}</style>`
})
html = html.replace('<div id="root"></div>', `<div id="root"></div><script>window.__ASTRAMAP_INLINE_ASSETS__=${JSON.stringify(inlineAssets)};</script>`)
html = html.replace(/\s+(?:src|href)="\/(?:assets|astramap|favicon)[^"]*"/g, '')
fs.writeFileSync(output, `export const figmaWebHtml = ${JSON.stringify(html)}\n`)
console.log(`Generated ${path.relative(root, output)} (${(Buffer.byteLength(html) / 1024).toFixed(0)} KB HTML)`)
