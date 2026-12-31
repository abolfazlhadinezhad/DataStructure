const Stack = require('./stack')

class BST {
  constructor() {
    this.root = null
  }

  insert(message) {
    const child = { message, left: null, right: null }
    if (!this.root) {
      this.root = child
      return true
    }
    let node = this.root
    while (node) {
      if (message.id === node.message.id) return false
      const side = message.id < node.message.id ? 'left' : 'right'
      if (!node[side]) {
        node[side] = child
        return true
      }
      node = node[side]
    }
  }

  search(id) {
    let node = this.root
    while (node) {
      if (id === node.message.id) return node.message
      node = id < node.message.id ? node.left : node.right
    }
    return null
  }

  delete(id) {
    let parent = null
    let node = this.root
    while (node && node.message.id !== id) {
      parent = node
      node = id < node.message.id ? node.left : node.right
    }
    if (!node) return false

    // در حالت دو فرزند، جانشین ترتیبی حداکثر یک فرزند دارد.
    if (node.left && node.right) {
      parent = node
      let successor = node.right
      while (successor.left) {
        parent = successor
        successor = successor.left
      }
      node.message = successor.message
      node = successor
    }
    const child = node.left || node.right
    if (!parent) this.root = child
    else if (parent.left === node) parent.left = child
    else parent.right = child
    return true
  }

  // پشتهٔ دستی مسیر بازگشت از زیر‌درخت چپ را نگه می‌دارد.
  traverse(visit = node => node.message) {
    const result = []
    const path = new Stack()
    let node = this.root
    while (node || !path.is_empty()) {
      while (node) {
        path.push(node)
        node = node.left
      }
      node = path.pop()
      result[result.length] = visit(node)
      node = node.right
    }
    return result
  }
}

module.exports = BST
