class LinkedList {
  constructor() {
    this.head = null
    this.tail = null
    this.size = 0
  }

  add_reply(reply) {
    const node = { data: reply, next: null }
    if (this.tail) this.tail.next = node
    else this.head = node
    this.tail = node
    this.size++
  }

  get_all_replies() {
    const result = []
    for (let node = this.head; node; node = node.next) {
      result[result.length] = node.data
    }
    return result
  }
}

module.exports = LinkedList
