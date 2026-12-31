class Stack {
  constructor() {
    this.top = null
  }

  is_empty() { return this.top === null }
  peek() { return this.top?.data ?? null }

  push(data) {
    this.top = { data, next: this.top }
  }

  pop() {
    if (this.is_empty()) return null
    const { data, next } = this.top
    this.top = next
    return data
  }

  recent() {
    const result = []
    const temp = new Stack()
    // انتقال دوم ترتیب اولیه را برمی‌گرداند.
    while (!this.is_empty()) {
      const message = this.pop()
      result[result.length] = message
      temp.push(message)
    }
    while (!temp.is_empty()) this.push(temp.pop())
    return result
  }

  remove(id) {
    let previous = null
    for (let node = this.top; node; node = node.next) {
      if (node.data.id === id) {
        if (previous) previous.next = node.next
        else this.top = node.next
        return true
      }
      previous = node
    }
    return false
  }
}

module.exports = Stack
