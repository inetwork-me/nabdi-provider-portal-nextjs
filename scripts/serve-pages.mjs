// Preview ./out (npm run build:pages) the way GitHub Pages serves it: under the base path, a folder answers with its
// index.html (a folder URL without the slash gets one), and any missing file answers 404 with out/404.html.
// Usage: npm run serve:pages  → http://localhost:3401/nabdi-provider-portal-nextjs/
import { createServer } from 'node:http'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { extname, join, normalize } from 'node:path'

const base = process.env.NEXT_PUBLIC_BASE_PATH ?? '/nabdi-provider-portal-nextjs'
const port = Number(process.env.PORT ?? 3401)
const root = 'out'
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.txt': 'text/plain; charset=utf-8', '.ico': 'image/x-icon', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.webp': 'image/webp' }

createServer((req, res) => {
  const url = new URL(req.url, 'http://x')
  let path = decodeURIComponent(url.pathname)
  if (path === '/' || path === base) {
    res.writeHead(302, { location: `${base}/` }).end()
    return
  }
  if (!path.startsWith(`${base}/`)) return notFound(res)
  path = path.slice(base.length)
  const file = normalize(join(root, path))
  if (!file.startsWith(normalize(root))) return notFound(res)
  if (existsSync(file) && statSync(file).isDirectory()) {
    if (!path.endsWith('/')) {
      res.writeHead(301, { location: `${base}${path}/${url.search}` }).end()
      return
    }
    return send(res, join(file, 'index.html'))
  }
  send(res, file)
}).listen(port, () => console.log(`GitHub Pages preview: http://localhost:${port}${base}/`))

function send(res, file) {
  if (!existsSync(file) || !statSync(file).isFile()) return notFound(res)
  res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' })
  res.end(readFileSync(file))
}
function notFound(res) {
  const page = join(root, '404.html')
  res.writeHead(404, { 'content-type': 'text/html; charset=utf-8' })
  res.end(existsSync(page) ? readFileSync(page) : 'Not found')
}
