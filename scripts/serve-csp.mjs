// Serve dist/ with the headers from vercel.json, so the Content-Security-Policy can be tried in a
// browser before deploying. Not part of the site: node scripts/serve-csp.mjs, then open :4173.
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
const cfg = JSON.parse(fs.readFileSync('vercel.json', 'utf8'))
const headers = Object.fromEntries(cfg.headers[0].headers.map((h) => [h.key, h.value]))
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' }
http.createServer((req, res) => {
  let file = path.join('dist', decodeURIComponent(req.url.split('?')[0]))
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = 'dist/index.html'
  res.writeHead(200, { ...headers, 'Content-Type': types[path.extname(file)] ?? 'application/octet-stream' })
  fs.createReadStream(file).pipe(res)
}).listen(4173, () => console.log('http://localhost:4173'))
