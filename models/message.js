const LinkedList = require('../data_structures/linked_list')

class Message {
  constructor(id, sender, text, createdAt = new Date().toISOString()) {
    this.id = id
    this.sender = sender
    this.text = text
    this.createdAt = createdAt
    this.replies = new LinkedList()
  }

  toJSON() {
    return { ...this, replies: this.replies.get_all_replies() }
  }
}

module.exports = Message
