import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { search, price } from './monid.js'
import { design, designPrice } from './designer.js'
import { randomUUID } from 'node:crypto'

const port = Number(process.env.PORT || 4186)
const host = '127.0.0.1:' + port
const enabled = Boolean(process.env.MONID_API_KEY)
const dev = process.argv.includes('--dev')
const vite =
  dev && (await (await import('vite')).createServer({ server: { middlewareMode: true, hmr: false } }))
const types = {
  js: 'text/javascript',
  css: 'text/css',
  html: 'text/html',
  svg: 'image/svg+xml',
  woff2: 'font/woff2',
  wav: 'audio/wav',
}
const requests = new Map()
const token = randomUUID()
async function explore(topic) {
  const record = await search(topic)
  try {
    const plan = await design(record)
    return { ...record, plan }
  } catch {
    // Keep the successful search visible even if the second provider fails.
    return { ...record, plan: null }
  }
}
const server = createServer(async (req, res) => {
  function send(status, data) {
    res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
    res.end(JSON.stringify(data))
  }
  const path = req.url.split('?')[0]
  if (req.headers.host !== host) return send(403, { error: 'Open Pocket Planet on ' + host })
  if (path === '/api/status')
    return send(200, { enabled, price: (price + designPrice).toFixed(5), token })
  if (path === '/api/search') {
    if (
      !enabled ||
      req.method !== 'POST' ||
      req.headers.origin !== 'http://' + host ||
      req.headers['x-planet'] !== token ||
      req.headers['content-type'] !== 'application/json'
    )
      return send(403, { error: 'Reconnect to your local Monid server.' })
    try {
      let input = ''
      for await (const chunk of req) {
        input += chunk
        if (input.length > 1600) return send(400, { error: 'Use a shorter topic.' })
      }
      const { query } = JSON.parse(input)
      if (typeof query !== 'string' || !query.trim() || query.length > 150)
        return send(400, { error: 'Enter a short topic.' })
      const key = query.trim().toLowerCase()
      if (!requests.has(key)) {
        if (requests.size >= 100) return send(429, { error: 'Local session limit reached.' })
        requests.set(key, explore(query.trim()))
      }
      const data = await requests.get(key)
      return send(200, data)
    } catch (err) {
      console.warn('Search stopped:', err.message)
      return send(502, {
        error:
          'Could not complete this search. Check Monid activity before retrying. Your planet is unchanged.',
      })
    }
  }
  if (dev) return vite.middlewares(req, res)
  const file = path === '/' ? '/index.html' : path
  if (/^\/(?:assets\/)?[\w.-]+\.(?:html|js|css|woff2|svg|wav)$/.test(file)) {
    try {
      const content = await readFile('dist' + file)
      const mime = types[file.split('.').pop()]
      const match = file.endsWith('.wav') && /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || '')
      if (match) {
        const start = Number(match[1]),
          end = Math.min(Number(match[2] || content.length - 1), content.length - 1)
        if (start > end) return res.writeHead(416).end()
        res.writeHead(206, {
          'Content-Type': mime,
          'Content-Length': end - start + 1,
          'Accept-Ranges': 'bytes',
          'Content-Range': 'bytes ' + start + '-' + end + '/' + content.length,
        })
        return res.end(content.subarray(start, end + 1))
      }
      res.writeHead(200, { 'Content-Type': mime, 'Content-Length': content.length })
      return res.end(content)
    } catch {}
  }
  res.writeHead(404).end()
})
server.listen(port, '127.0.0.1', () =>
  console.log('Pocket Planet at http://' + host, enabled ? '(Monid connected)' : '(offline)'),
)
