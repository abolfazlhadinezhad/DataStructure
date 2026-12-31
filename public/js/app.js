import { $, api, el, icon } from './common.js'
import { showStructures } from './visualization.js'

let me, members, order = 'recent', query = '', threadId, toastTimer, revision = 0
const feed = $('#feed')
const thread = $('#thread')
const search = $('#search input')
const clear = $('#search button[type=button]')
const fa = value => value.toLocaleString('fa-IR')
const date = new Intl.DateTimeFormat('fa-IR', { day: 'numeric', month: 'long' })
const clock = new Intl.DateTimeFormat('fa-IR', { hour: '2-digit', minute: '2-digit' })

function notify(error) {
  const toast = $('#toast')
  const parent = $('dialog[open]') || document.body
  parent.append(toast)
  toast.textContent = error.message
  toast.hidden = false
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => { toast.hidden = true }, 3600)
}

function avatar(name) {
  let index = 0
  for (const char of name) index = (index * 31 + char.charCodeAt(0)) % 6
  const face = el('span', 'avatar tone' + index)
  face.setAttribute('aria-hidden', 'true')
  face.append(el('span', '', ['🐯', '🐨', '🐼', '🦊', '🐰', '🐻'][index]))
  return face
}

function person(user) {
  const item = el('div', 'person')
  const info = el('div')
  const handle = el('small', '', '@' + user.username)
  handle.dir = 'ltr'
  info.append(el('strong', '', user.displayName), handle)
  item.append(avatar(user.username), info)
  item.title = 'عضویت از ' + new Date(user.createdAt).toLocaleDateString('fa-IR')
  return item
}

function card(post, mode = 'message') {
  const mine = me.username === post.sender
  const item = el('article', mine ? 'mine' : '')
  const head = el('div', 'byline')
  const user = members.find(member => member.username === post.sender)
  const name = el('strong', '', user?.displayName || post.sender)
  name.title = '@' + post.sender
  head.append(name)
  if (mine) head.append(el('small', 'self', 'شما'))
  const time = new Date(post.createdAt)
  const stamp = el('time', '', (time.toDateString() === new Date().toDateString() ? '' : date.format(time) + '، ') + clock.format(time))
  stamp.dateTime = post.createdAt
  stamp.title = time.toLocaleString('fa-IR')
  head.append(stamp)
  if (mode !== 'reply') head.append(el('bdi', 'id', '#' + post.id))
  const text = el('p', '', post.text)
  text.dir = 'auto'
  const body = el('div', 'content')
  body.append(head, text)
  if (mode === 'message') {
    const actions = el('div', 'actions')
    const reply = el('button', 'reply', 'پاسخ')
    reply.prepend(icon('reply'))
    reply.onclick = () => openThread(post.id, true)
    actions.append(reply)
    const count = post.replies.length
    if (count) {
      const view = el('button', 'view', fa(count) + ' پاسخ')
      view.append(icon('arrow'))
      view.onclick = () => openThread(post.id, false)
      actions.append(view)
    } else actions.append(el('small', 'none', 'بدون پاسخ'))
    if (mine) {
      const remove = el('button', 'remove')
      remove.title = 'حذف پیام'
      remove.setAttribute('aria-label', remove.title)
      remove.append(icon('trash'))
      remove.onclick = () => confirmDelete(post.id)
      actions.append(remove)
    }
    body.append(actions)
  }
  item.append(avatar(post.sender), body)
  return item
}

function empty(title, description) {
  const block = el('div', 'empty')
  const bird = el('img')
  bird.src = '/assets/flight.svg'
  bird.alt = ''
  block.append(bird, el('h2', '', title), el('p', '', description))
  return block
}

async function refresh(reset = true) {
  const current = ++revision
  $('#refresh').disabled = true
  try {
    const request = query ? api('messages/' + query).then(post => [post]).catch(error => {
      if (error.status !== 404) throw error
      return []
    }) : api('messages?order=' + order)
    const [users, shown] = await Promise.all([api('users'), request])
    if (current !== revision) return
    members = users
    $('#count').textContent = fa(users.length)
    $('#users').replaceChildren(...members.map(person))
    $('#today').textContent = new Date().toLocaleDateString('fa-IR', { weekday: 'long', month: 'long', day: 'numeric' })
    $('#total').textContent = fa(users.length) + ' عضو  •  ' + fa(shown.length) + (query ? ' نتیجه' : ' پیام')
    for (const mode of ['recent', 'sorted']) {
      $('#' + mode).classList.toggle('active', !query && order === mode)
    }
    feed.replaceChildren(...shown.map(post => card(post)))
    if (query) feed.prepend(el('strong', 'result', 'نتیجهٔ جستجو برای شناسهٔ ' + query))
    if (!shown.length) feed.append(query ? empty('پیامی پیدا نشد', 'شناسه را بررسی کن یا جستجو را پاک کن.') :
      empty('اولین پیام را تو بنویس!', 'گفت‌وگو را با یک سلام شروع کن.'))
    if (reset) feed.scrollTop = 0
  } catch (error) {
    if (current !== revision) return
    notify(error)
    $('#total').textContent = 'دریافت اطلاعات ناموفق بود'
  } finally {
    if (current === revision) $('#refresh').disabled = false
  }
}

async function openThread(id, focus) {
  try {
    const post = await api('messages/' + id)
    if (!thread.open || threadId !== id) $('#respond textarea').value = ''
    threadId = id
    $('#thread-title').textContent = 'پاسخ‌ها (' + fa(post.replies.length) + ')'
    const chain = $('#chain')
    chain.replaceChildren(card(post, 'parent'), ...post.replies.map(reply => card(reply, 'reply')))
    if (!post.replies.length) chain.append(el('p', 'hint', 'هنوز پاسخی ثبت نشده است.'))
    if (!thread.open) thread.showModal()
    chain.scrollTop = focus ? chain.scrollHeight : 0
    if (focus) $('#respond textarea').focus()
  } catch (error) { notify(error) }
}

function confirmDelete(id) {
  const dialog = $('#confirm')
  dialog.returnValue = ''
  dialog.onclose = async () => {
    if (dialog.returnValue !== 'delete') return
    try {
      await api('messages/' + id, 'DELETE')
      clearQuery()
      await refresh(false)
    } catch (error) { notify(error) }
  }
  dialog.showModal()
}

function clearQuery() {
  search.value = query = ''
  clear.hidden = true
}

for (const form of document.querySelectorAll('.write')) {
  const field = form.querySelector('textarea')
  const button = form.querySelector('button')
  field.onkeydown = event => {
    if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
      event.preventDefault()
      if (!button.disabled) form.requestSubmit()
    }
  }
  form.onsubmit = async event => {
    event.preventDefault()
    if (!field.value.trim()) return notify(Error('ابتدا متنی بنویس.'))
    const replying = form.id === 'respond'
    button.disabled = field.disabled = true
    try {
      await api(replying ? 'messages/' + threadId + '/replies' : 'messages', 'POST', { text: field.value })
      field.value = ''
      if (replying) await openThread(threadId, true)
      else {
        clearQuery()
        order = 'recent'
      }
      await refresh(!replying)
    } catch (error) { notify(error) }
    finally {
      button.disabled = field.disabled = false
      field.focus()
    }
  }
}

search.oninput = () => { clear.hidden = !search.value && !query }
$('#search').onsubmit = event => {
  event.preventDefault()
  const id = search.value.trim().replace(/^#/, '').replace(/[۰-۹٠-٩]/g, digit => digit.charCodeAt(0) % 16)
  if (!/^[0-9]{6}$/.test(id)) return notify(Error('شناسهٔ شش‌رقمی پیام را وارد کن.'))
  query = id
  refresh()
}
clear.onclick = () => { clearQuery(); refresh() }
$('#refresh').onclick = () => refresh(false)
for (const mode of ['recent', 'sorted']) {
  $('#' + mode).onclick = () => { order = mode; clear.onclick() }
}
function menu(open) {
  $('#side').classList.toggle('open', open)
  $('#shade').hidden = !open
}
$('#menu').onclick = () => menu(true)
$('#shade').onclick = $('#side .mobile').onclick = () => menu(false)
$('#room').onclick = () => { menu(false); $('#recent').click() }
$('#visualize').onclick = () => { menu(false); showStructures().catch(notify) }
document.onkeydown = event => { if (event.key === 'Escape') menu(false) }
for (const button of document.querySelectorAll('dialog header button')) {
  button.onclick = () => button.closest('dialog').close()
}
$('#logout').onclick = async () => {
  try {
    await api('logout', 'POST', {})
    location.replace('/login.html')
  } catch (error) { notify(error) }
}

try {
  me = await api('me')
  $('#me').prepend(person(me))
  await refresh()
} catch (error) { notify(error) }
