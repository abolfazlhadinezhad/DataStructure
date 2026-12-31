const test = require('node:test')
const assert = require('node:assert/strict')
const BST = require('../data_structures/bst')

test('empty, search, duplicate and in-order', () => {
  const tree = new BST()
  assert.deepEqual(tree.traverse(), [])
  assert.equal(tree.delete(4), false)
  assert.equal(tree.search(4), null)
  const root = { id: 4 }
  assert.ok(tree.insert(root))
  assert.equal(tree.insert({ id: 4 }), false)
  for (const id of [7, 3, 5]) tree.insert({ id })
  assert.equal(tree.search(4), root)
  assert.equal(tree.search(6), null)
  assert.deepEqual(tree.traverse().map(m => m.id), [3, 4, 5, 7])
})

for (const id of [1, 6, 3, 8]) {
  test('delete leaf, single child, two children or root: ' + id, () => {
    const tree = new BST()
    const ids = [8, 3, 1, 6, 5, 14, 10, 11]
    for (const key of ids) tree.insert({ id: key })
    assert.ok(tree.delete(id))
    assert.equal(tree.search(id), null)
    assert.deepEqual(tree.traverse().map(m => m.id),
      [1, 3, 5, 6, 8, 10, 11, 14].filter(key => key !== id))
    while (tree.root) assert.ok(tree.delete(tree.root.message.id))
    assert.deepEqual(tree.traverse(), [])
  })
}
