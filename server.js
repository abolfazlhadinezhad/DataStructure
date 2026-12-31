const http = require('node:http')
const fs = require('node:fs')
const path = require('node:path')
const { randomBytes } = require('node:crypto')
const HashTable = require('./data_structures/hash_table')
const Storage = require('./storage/storage_handler')
const { Messenger, check } = require('./services/messenger')

const mime = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.ttf': 'font/ttf' }

function asset(url, res) {
  if (url === '/') url = '/index.html'
  const ext = path.extname(url)
  check(/^\/(?:js\/|css\/|assets\/|fonts\/)?[a-zA-Z0-9_-]+\.[a-z]+$/.test(url) && mime[ext], 'مسیر پیدا نشد.', 404)
  let file = path.join(__dirname, 'public', url)
  if (url.startsWith('/fonts/') && ext === '.ttf') {
    file = path.join(__dirname, url)
    if (!fs.existsSync(file)) file = path.join(__dirname, 'font', path.basename(url))
  }
  check(fs.existsSync(file), 'فایل پیدا نشد.', 404)
  res.setHeader('Content-Type', mime[ext] + (ext === '.ttf' ? '' : '; charset=utf-8'))
  res.end(fs.readFileSync(file))
}

async function readBody(req) {
  check(req.headers['content-type']?.split(';')[0] === 'application/json', 'قالب ورودی باید JSON باشد.', 415)
  let raw = ''
  req.setEncoding('utf8')
  for await (const chunk of req) {
    raw += chunk
    check(raw.length <= 16384, 'درخواست بیش از حد بزرگ است.', 413)
  }
  let data
  try { data = JSON.parse(raw) } catch { check(false, 'JSON معتبر نیست.') }
  check(data && typeof data === 'object' && !Array.isArray(data), 'ورودی نامعتبر است.')
  return data
}

function createServer(file) {
  const app = new Messenger(new Storage(file))
  const sessions = new HashTable(101)
  return http.createServer(async (req, res) => {
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Content-Security-Policy', "default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'")
    function json(data, status = 200) {
      res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' })
      res.end(JSON.stringify(data))
    }
    try {
      const { method, headers } = req
      const { pathname, searchParams } = new URL(req.url, 'http://localhost')
      check(/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(headers.host), 'میزبان نامعتبر است.', 403)
      if (!pathname.startsWith('/api/')) return asset(pathname, res)
      if (headers.origin) check(headers.origin === 'http://' + headers.host, 'مبدأ نامعتبر است.', 403)
      const body = method === 'POST' ? await readBody(req) : {}
      const token = headers.cookie?.match(/(?:^|;\s*)ava=([a-f0-9]{64})(?:;|$)/)?.[1] || ''
      const route = method + ' ' + pathname
      const cookie = 'Path=/; HttpOnly; SameSite=Strict'
      if (route === 'POST /api/register') return json(app.register(body), 201)
      if (route === 'POST /api/login') {
        const profile = app.login(body)
        const key = randomBytes(32).toString('hex')
        sessions.delete(token)
        sessions.insert(key, profile.username)
        res.setHeader('Set-Cookie', 'ava=' + key + '; ' + cookie)
        return json(profile)
      }
      if (route === 'POST /api/logout') {
        sessions.delete(token)
        res.setHeader('Set-Cookie', 'ava=; Max-Age=0; ' + cookie)
        return json({ ok: true })
      }
      const sender = sessions.get(token)
      check(sender, 'دوباره وارد حساب شوید.', 401)
      if (route === 'GET /api/me') return json(app.users.get(sender).profile())
      if (route === 'GET /api/users') return json(app.profiles())
      if (route === 'GET /api/structures') return json(app.structures())
      if (route === 'GET /api/messages') {
        const order = searchParams.get('order') || 'recent'
        check(order === 'recent' || order === 'sorted', 'ترتیب نامعتبر است.')
        return json(order === 'sorted' ? app.tree.traverse() : app.stack.recent())
      }
      if (route === 'POST /api/messages') return json(app.send(sender, body.text), 201)
      const match = pathname.match(/^\/api\/messages\/(\d{6})(\/replies)?$/)
      if (match) {
        const id = Number(match[1])
        if (match[2] && method === 'POST') return json(app.reply(sender, id, body.text), 201)
        if (!match[2] && method === 'GET') return json(app.search(id))
        if (!match[2] && method === 'DELETE') {
          app.remove(sender, id)
          return json({ ok: true })
        }
      }
      json({ error: 'مسیر پیدا نشد.' }, 404)
    } catch (error) {
      if (!error.status || error.status >= 500) console.error(error)
      json({ error: error.status ? error.message : 'خطای داخلی سرور' }, error.status || 500)
    }
  })
}

if (require.main === module) {
  const port = Number(process.env.PORT || 3000)
  try {
    createServer().listen(port, '127.0.0.1', () => console.log('http://127.0.0.1:' + port))
  } catch (error) {
    console.error('راه‌اندازی متوقف شد. فایل داده را بررسی کنید. ' + error.message)
    process.exitCode = 1
  }
}

module.exports = createServer
