const { randomBytes, randomUUID, scryptSync, timingSafeEqual } = require('node:crypto')

class User {
  constructor(username, displayName, password) {
    this.id = randomUUID()
    this.username = username
    this.displayName = displayName
    const salt = randomBytes(16).toString('hex')
    this.passwordHash = salt + ':' + scryptSync(password, salt, 64).toString('hex')
    this.createdAt = new Date().toISOString()
  }

  matches(password) {
    const [salt, hash] = this.passwordHash.split(':')
    return timingSafeEqual(scryptSync(password, salt, 64), Buffer.from(hash, 'hex'))
  }

  profile() {
    const { id, username, displayName, createdAt } = this
    return { id, username, displayName, createdAt }
  }
}

module.exports = User
