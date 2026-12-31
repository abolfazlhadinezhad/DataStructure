const fs = require('node:fs')
const path = require('node:path')
const { randomUUID } = require('node:crypto')
const HashTable = require('../data_structures/hash_table')

function validate(data) {
  const ids = new HashTable(101)
  const validId = id => typeof id === 'string' && /^[a-f\d]{8}(-[a-f\d]{4}){3}-[a-f\d]{12}$/.test(id) && ids.insert(id, true)
  const validText = (text, max) => typeof text === 'string' && text.trim() && text.length <= max
  const validTime = time => typeof time === 'string' && new Date(time).toISOString() === time
  const validPost = post => validText(post.text, 2000) && validTime(post.createdAt) && typeof post.sender === 'string'
  if (!Array.isArray(data.users) || !Array.isArray(data.messages)) throw Error('ساختار فایل معتبر نیست')
  for (const user of data.users) {
    if (!validId(user.id) || !validTime(user.createdAt) || !validText(user.displayName, 40) ||
        typeof user.username !== 'string' || !/^[a-z0-9_]{3,24}$/.test(user.username) ||
        typeof user.passwordHash !== 'string' || !/^[a-f\d]{32}:[a-f\d]{128}$/.test(user.passwordHash) ||
        Object.keys(user).length !== 5) throw Error('اطلاعات کاربر نامعتبر است')
  }
  for (const message of data.messages) {
    if (!Number.isInteger(message.id) || message.id < 100000 || message.id > 999999 ||
        !validPost(message) || !Array.isArray(message.replies) || Object.keys(message).length !== 5) {
      throw Error('اطلاعات پیام نامعتبر است')
    }
    for (const reply of message.replies) {
      if (!validId(reply.id) || !validPost(reply) || reply.messageId !== message.id || Object.keys(reply).length !== 5) {
        throw Error('اطلاعات پاسخ نامعتبر است')
      }
    }
  }
  return data
}

class Storage {
  constructor(file = path.join(__dirname, '../data/messenger.json')) {
    this.file = file
  }

  read() {
    try { return fs.readFileSync(this.file, 'utf8') }
    catch (error) {
      if (error.code === 'ENOENT') return null
      throw error
    }
  }

  load() {
    this.raw = this.read()
    if (this.raw !== null && !this.raw.trim()) console.warn('فایل خالی است. با اولین تغییر مقداردهی می‌شود.')
    return validate(this.previous())
  }

  // تنها برای شروع برنامه و بازگرداندن آخرین نسخهٔ سالم پس از خطای دیسک
  previous() {
    return this.raw?.trim() ? JSON.parse(this.raw) : { users: [], messages: [] }
  }

  save(data) {
    const temp = this.file + '.' + randomUUID() + '.tmp'
    try {
      const raw = JSON.stringify(data, null, 2)
      fs.mkdirSync(path.dirname(this.file), { recursive: true })
      fs.writeFileSync(temp, raw, { flag: 'wx', mode: 0o600, flush: true })
      if (this.read() !== this.raw) throw Error('فایل خارج از برنامه تغییر کرده است')
      fs.renameSync(temp, this.file)
      this.raw = raw
    } catch (error) {
      fs.rmSync(temp, { force: true })
      throw Object.assign(Error('ذخیره انجام نشد. فایل داده و دسترسی نوشتن را بررسی کنید.', { cause: error }), { status: 503 })
    }
  }
}

module.exports = Storage
