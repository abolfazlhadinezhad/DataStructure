const { randomUUID } = require('node:crypto')

class Reply {
  constructor(messageId, sender, text) {
    this.id = randomUUID()
    this.messageId = messageId
    this.sender = sender
    this.text = text
    this.createdAt = new Date().toISOString()
  }
}

module.exports = Reply
