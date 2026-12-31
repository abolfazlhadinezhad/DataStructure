import { $, api, el } from './common.js'

const drawing = $('#drawing')
const dialog = $('#diagram')
const tabs = dialog.querySelectorAll('nav button')

function caption(title, text) {
  drawing.replaceChildren(el('h2', '', title), el('p', 'hint', text))
}

function entry(post, label) {
  const box = el('div', 'entry')
  box.append(el('bdi', '', label), el('span', '', post.text), el('bdi', '', '@' + post.sender))
  return box
}

function stackView({ stack }) {
  caption('پشتهٔ پیام‌ها', 'آخرین پیام در بالای پشته قرار دارد و اولین پیام خروجی است.')
  for (const [index, message] of stack.entries()) {
    const box = entry(message, '#' + message.id)
    if (!index) box.prepend(el('b', '', 'top'))
    drawing.append(box)
  }
  if (!stack.length) drawing.append(el('p', 'hint', 'پشته خالی است.'))
}

function listView({ stack }) {
  caption('لیست پیوندی پاسخ‌ها', 'یک پیام انتخاب کن تا پاسخ‌های آن را از اولین گره تا آخرین گره ببینی.')
  if (!stack.length) return drawing.append(el('p', 'hint', 'هنوز پیامی ثبت نشده است.'))
  const select = el('select')
  select.setAttribute('aria-label', 'انتخاب پیام')
  for (const post of stack) {
    select.add(new Option('#' + post.id + '  ·  ' + post.text.slice(0, 45), post.id))
  }
  const chain = el('div', 'links')
  select.onchange = () => {
    const replies = stack[select.selectedIndex].replies
    chain.replaceChildren()
    for (const [index, reply] of replies.entries()) {
      const box = entry(reply, 'گره ' + (index + 1).toLocaleString('fa-IR'))
      if (!index) box.prepend(el('b', '', 'head'))
      if (index === replies.length - 1) box.append(el('b', '', 'tail'))
      chain.append(box, el('div', 'pointer', '↓'))
    }
    chain.append(el('bdi', '', replies.length ? 'null' : 'head = tail = null'))
  }
  drawing.append(select, chain)
  select.selectedIndex = Math.max(0, stack.findIndex(post => post.replies.length))
  select.onchange()
}

function hashView({ buckets }) {
  caption('جدول هش کاربران', 'هر خانه یک شماره دارد. خانه‌های نارنجی چند نام کاربری با هش یکسان دارند.')
  const grid = el('div', 'buckets')
  for (const [index, chain] of buckets.entries()) {
    const row = el('div', chain.length > 1 ? 'collision' : '')
    row.append(el('b', '', index))
    row.append(el('span', '', chain.length ? chain.join(' → ') : '∅'))
    grid.append(row)
  }
  drawing.append(grid)
}

function svgNode(tag, attributes) {
  const shape = document.createElementNS('http://www.w3.org/2000/svg', tag)
  for (const [key, value] of Object.entries(attributes)) shape.setAttribute(key, value)
  return shape
}

function treeView({ root, nodes }) {
  caption('درخت جستجوی دودویی', 'کلید هر گره شناسهٔ پیام است. کلیدهای کوچک‌تر سمت چپ و بزرگ‌تر سمت راست‌اند.')
  if (!root) return drawing.append(el('p', 'hint', 'درخت خالی است.'))
  // جای افقی مطابق رتبهٔ پیمایش میانی است. عمق با دنبال کردن یال‌های واقعی به دست می‌آید.
  const chart = svgNode('svg', { width: nodes.length * 86 + 30, class: 'tree', dir: 'ltr' })
  const pending = [{ id: root, y: 42 }]
  let height = 0
  for (const point of pending) {
    const index = nodes.findIndex(node => node.id === point.id)
    const x = index * 86 + 58
    const y = point.y
    height = Math.max(height, y + 44)
    if (point.parent) chart.prepend(svgNode('line', { x1: point.parent, y1: y - 88, x2: x, y2: y }))
    chart.append(svgNode('rect', { x: x - 38, y: y - 21, width: 76, height: 42, rx: 14, class: point.id === root ? 'root' : '' }))
    const label = svgNode('text', { x, y: y + 5, 'text-anchor': 'middle' })
    label.textContent = point.id
    chart.append(label)
    for (const id of [nodes[index].left, nodes[index].right]) {
      if (id) pending[pending.length] = { id, parent: x, y: y + 88 }
    }
  }
  chart.setAttribute('height', height)
  const scroll = el('div', 'canvas')
  scroll.append(chart)
  drawing.append(scroll)
  scroll.scrollLeft = Math.max(0, nodes.findIndex(n => n.id === root) * 86 + 58 - scroll.clientWidth / 2)
}

export async function showStructures() {
  const data = await api('structures')
  const views = [stackView, treeView, listView, hashView]
  tabs.forEach((tab, index) => {
    tab.onclick = () => {
      tabs.forEach(button => button.classList.toggle('active', button === tab))
      views[index](data)
      drawing.scrollTop = 0
    }
  })
  dialog.showModal()
  tabs[0].click()
}
