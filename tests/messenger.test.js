const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const os = require('node:os')
const { randomUUID } = require('node:crypto')
const { Messenger } = require('../services/messenger')
const Storage = require('../storage/storage_handler')
const createServer = require('../server')

function setup(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ava-'))
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  return path.join(dir, 'test.json')
}
const account = { username: 'Sara', displayName: 'سارا', password: randomUUID() }
const other = { username: 'omid', displayName: 'امید', password: randomUUID() }

test('registration, normalization and password privacy', t => {
  const file = setup(t)
  const app = new Messenger(new Storage(file))
  assert.throws(() => app.register({ ...account, displayName: ' ' }))
  assert.throws(() => app.register({ ...account, password: 'x' }))
  const profile = app.register(account)
  assert.throws(() => app.register({ ...account, username: 'sara' }), { status: 409 })
  assert.deepEqual(app.login(account), profile)
  assert.throws(() => app.login({ ...account, password: randomUUID() }), { status: 401 })
  assert.equal(profile.username, 'sara')
  assert.equal(JSON.stringify(app.profiles()).includes('passwordHash'), false)
  assert.equal(fs.readFileSync(file, 'utf8').includes(account.password), false)
})

test('shared references, order, ownership, deletion and restart', t => {
  const file = setup(t)
  const restart = () => new Messenger(new Storage(file))
  let app = restart()
  app.register(account)
  app.register(other)
  assert.throws(() => app.send('sara', '   '))
  const first = app.send('sara', 'hello')
  const second = app.send('omid', 'سلام')
  assert.equal(app.stack.peek(), app.search(second.id))
  app.reply('omid', first.id, 'یک')
  app.reply('sara', first.id, 'دو')
  assert.throws(() => app.remove('omid', first.id), { status: 403 })
  const before = JSON.stringify(app.structures())
  app = restart()
  assert.equal(JSON.stringify(app.structures()), before)
  assert.equal(app.profiles().length, 2)
  assert.equal(app.login(account).displayName, 'سارا')
  assert.deepEqual(app.stack.recent().map(m => m.id), [second.id, first.id])
  assert.deepEqual(app.search(first.id).replies.get_all_replies().map(r => r.text), ['یک', 'دو'])
  assert.equal(app.stack.recent()[1], app.search(first.id))
  assert.equal(app.search(second.id).replies.size, 0)
  app.remove('sara', first.id)
  for (const service of [app, restart()]) {
    assert.throws(() => service.search(first.id), { status: 404 })
    assert.deepEqual(service.stack.recent(), service.tree.traverse())
    assert.equal(service.tree.root.message.id, second.id)
  }
  assert.equal(fs.readFileSync(file, 'utf8').includes('یک'), false)
})

test('empty, malformed and externally modified files are handled without data loss', t => {
  const file = setup(t)
  fs.writeFileSync(file, '')
  const app = new Messenger(new Storage(file))
  app.register(account)
  const post = app.send('sara', 'اصل')
  const data = JSON.parse(fs.readFileSync(file))
  data.messages[0].sender = 'ghost'
  for (const raw of ['{', '{}', JSON.stringify(data), JSON.stringify({ users: [null], messages: [] })]) {
    fs.writeFileSync(file, raw)
    assert.throws(() => new Messenger(new Storage(file)))
    assert.throws(() => app.remove('sara', post.id), { status: 503 })
    assert.equal(app.search(post.id).text, 'اصل')
    assert.equal(fs.readFileSync(file, 'utf8'), raw)
  }
})

test('HTTP sessions, real search, replies, permissions and logout', async t => {
  const server = createServer(setup(t))
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  t.after(() => server.close())
  const base = 'http://127.0.0.1:' + server.address().port + '/api/'
  let cookie = ''
  async function request(path, status, body, method = body ? 'POST' : 'GET') {
    const result = await fetch(base + path, { method, body: JSON.stringify(body),
      headers: { cookie, 'Content-Type': 'application/json' } })
    assert.equal(result.status, status, path)
    if (path === 'login') cookie = result.headers.get('set-cookie').split(';')[0]
    return result.json()
  }
  await request('me', 401)
  await request('register', 201, account)
  await request('register', 201, other)
  await request('login', 200, account)
  const owner = cookie
  const post = await request('messages', 201, { text: 'الف', sender: 'omid' })
  const path = 'messages/' + post.id
  assert.equal(post.sender, 'sara')
  await request('login', 200, other)
  await request(path, 403, null, 'DELETE')
  await request(path + '/replies', 201, { text: 'ب' })
  assert.equal((await request(path, 200)).replies[0].sender, 'omid')
  assert.equal((await request('users', 200)).length, 2)
  assert.equal((await request('messages?order=sorted', 200))[0].id, post.id)
  assert.equal((await request('structures', 200)).root, post.id)
  await request('logout', 200, {})
  await request('messages', 401)
  cookie = owner
  await request('me', 401)
  await request('login', 200, account)
  await request(path, 200, null, 'DELETE')
  await request(path, 404)
})
