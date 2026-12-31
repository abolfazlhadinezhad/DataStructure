class HashTable {
  constructor(capacity = 17) {
    this.buckets = new Array(capacity).fill(null)
  }

  hash_function(key) {
    let hash = 0
    for (let i = 0; i < key.length; i++) {
      hash = (hash * 31 + key.charCodeAt(i)) % this.buckets.length
    }
    return hash
  }

  get(key) {
    let node = this.buckets[this.hash_function(key)]
    while (node) {
      if (node.key === key) return node.user
      node = node.next
    }
    return null
  }

  insert(key, user) {
    if (this.get(key) !== null) return false
    const index = this.hash_function(key)
    // برخورد با افزودن گره به ابتدای زنجیره حل می‌شود.
    this.buckets[index] = { key, user, next: this.buckets[index] }
    return true
  }

  delete(key) {
    const index = this.hash_function(key)
    let previous = null
    let node = this.buckets[index]
    while (node) {
      if (node.key === key) {
        if (previous) previous.next = node.next
        else this.buckets[index] = node.next
        return true
      }
      previous = node
      node = node.next
    }
    return false
  }

  *values() {
    for (const head of this.buckets) {
      for (let node = head; node; node = node.next) yield node.user
    }
  }
}

module.exports = HashTable
