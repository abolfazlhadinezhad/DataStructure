const { randomInt } = require('node:crypto')
const HashTable = require('../data_structures/hash_table')
const Stack = require('../data_structures/stack')
const BST = require('../data_structures/bst')
const User = require('../models/user')
const Message = require('../models/message')
const Reply = require('../models/reply')

function check(condition, message, status = 400) {
  if (!condition) throw Object.assign(new Error(message), { status })
}

function clean(value, max) {
  return typeof value === 'string' && value.trim() && value.length <= max
}

function credentials(username, password) {
  check(typeof username === 'string' && /^[a-z0-9_]{3,24}$/i.test(username),
    'نام کاربری باید ۳ تا ۲۴ حرف انگلیسی، عدد یا زیرخط باشد.')
  check(clean(password, 128) && password.length >= 8, 'رمز عبور باید ۸ تا ۱۲۸ نویسه باشد.')
  return username.toLowerCase()
}

class Messenger {
  constructor(storage) {
    this.storage = storage
    this.restore(storage.load())
  }

  restore({ users, messages }) {
    this.users = new HashTable()
    this.stack = new Stack()
    this.tree = new BST()
    for (const row of users) {
      const user = Object.assign(Object.create(User.prototype), row)
      check(this.users.insert(user.username, user), 'نام کاربری تکراری در فایل')
    }
    for (const row of messages) {
      const message = new Message(row.id, row.sender, row.text, row.createdAt)
      check(this.users.get(row.sender) && this.tree.insert(message), 'فرستنده نامعتبر یا پیام تکراری در فایل')
      this.stack.push(message)
      for (const reply of row.replies) {
        check(this.users.get(reply.sender), 'فرستندهٔ پاسخ در فایل وجود ندارد')
        message.replies.add_reply(reply)
      }
    }
  }

  save() {
    try {
      // درج در ابتدای زنجیره و بالای پشته انجام می‌شود، پس ترتیب ذخیره معکوس است.
      this.storage.save({
        users: Array.from(this.users.values()).reverse(),
        messages: this.stack.recent().reverse()
      })
    } catch (error) {
      this.restore(this.storage.previous())
      throw error
    }
  }

  register({ username, displayName, password }) {
    const key = credentials(username, password)
    check(clean(displayName, 40), 'نام نمایشی را بین ۱ تا ۴۰ نویسه وارد کنید.')
    check(!this.users.get(key), 'این نام کاربری قبلاً ثبت شده است.', 409)
    const user = new User(key, displayName.trim(), password)
    this.users.insert(key, user)
    this.save()
    return user.profile()
  }

  login({ username, password }) {
    const user = this.users.get(credentials(username, password))
    check(user?.matches(password), 'نام کاربری یا رمز عبور درست نیست.', 401)
    return user.profile()
  }

  profiles() {
    return Array.from(this.users.values(), user => user.profile())
  }

  search(id) {
    const message = this.tree.search(id)
    check(message, 'پیامی با این شناسه پیدا نشد.', 404)
    return message
  }

  send(sender, text) {
    check(this.users.get(sender), 'ابتدا وارد شوید.', 401)
    check(clean(text, 2000), 'متن پیام باید بین ۱ تا ۲۰۰۰ نویسه باشد.')
    check(this.stack.size < 900000, 'همهٔ شناسه‌های شش‌رقمی در استفاده‌اند.', 409)
    let id = randomInt(100000, 1000000)
    while (this.tree.search(id)) id = id === 999999 ? 100000 : id + 1
    const message = new Message(id, sender, text.trim())
    this.tree.insert(message)
    this.stack.push(message)
    this.save()
    return message
  }

  reply(sender, id, text) {
    const message = this.search(id)
    check(this.users.get(sender), 'ابتدا وارد شوید.', 401)
    check(clean(text, 2000), 'متن پاسخ باید بین ۱ تا ۲۰۰۰ نویسه باشد.')
    const reply = new Reply(id, sender, text.trim())
    message.replies.add_reply(reply)
    this.save()
    return reply
  }

  remove(sender, id) {
    check(this.search(id).sender === sender, 'فقط فرستنده می‌تواند پیام را حذف کند.', 403)
    this.tree.delete(id)
    this.stack.remove(id)
    this.save()
  }

  structures() {
    const buckets = this.users.buckets.map(head => {
      const keys = []
      for (let node = head; node; node = node.next) keys[keys.length] = node.key
      return keys
    })
    const nodes = this.tree.traverse(node => ({
      id: node.message.id,
      left: node.left?.message.id ?? null,
      right: node.right?.message.id ?? null
    }))
    return { buckets, nodes, root: this.tree.root?.message.id ?? null, stack: this.stack.recent() }
  }
}

module.exports = { Messenger, check }
