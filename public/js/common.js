const paths = {
  user: 'M20 21v-2a6 6 0 0 0-6-6h-4a6 6 0 0 0-6 6v2 M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
  badge: 'M2 5h20v14H2z M14 10h5m-5 4h3M5 15q3-4 6 0 M10 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  lock: 'M6 10h12q2 0 2 2v7q0 2-2 2H6q-2 0-2-2v-7q0-2 2-2M7 10V7a5 5 0 0 1 10 0v3m-5 5v2',
  eye: 'M2 12Q12-4 22 12Q12 28 2 12 M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  hidden: 'M3 3l18 18M9 5q7-2 13 7l-3 4M5 8l-3 4q6 9 13 7',
  arrow: 'M20 12H4m7-7-7 7 7 7',
  chat: 'M3 11a9 8 0 1 1 5 7.2L3 20l1-5Q3 13 3 11M8 10h8m-8 4h5',
  users: 'M16 21v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0M17 4a4 4 0 0 1 0 7m1 4q4 1 4 6',
  search: 'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0M16 16l5 5',
  refresh: 'M20 10A8 8 0 0 0 5 6l-2 3m0-5v5h5m-4 5a8 8 0 0 0 15 4l2-3m0 5v-5h-5',
  clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2',
  sort: 'M6 4v16m-4-4 4 4 4-4M11 5h10m-10 5h7m-7 5h4',
  tree: 'M9 3h6v5H9z M12 8v4M5 16v-4h14v4M2 16h6v5H2zM16 16h6v5h-6z',
  stack: 'M2 7l10-5 10 5-10 5z M2 12l10 5 10-5M2 17l10 5 10-5',
  link: 'M9 15l6-6M10 7l2-2a5 5 0 0 1 7 7l-2 2M14 17l-2 2a5 5 0 0 1-7-7l2-2',
  hash: 'M10 3 6 21M18 3l-4 18M4 9h17M3 15h17',
  send: 'M2 12 22 3l-4 18-6-6-4 4v-5L2 12zM8 14 22 3',
  reply: 'M9 5 2 12l7 7v-4q9-1 13 5 0-11-13-11Z',
  trash: 'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7',
  exit: 'M10 4H4v16h6M9 12h13m-5-5 5 5-5 5',
  close: 'M6 6l12 12M6 18 18 6',
  menu: 'M3 5h18M3 12h18M3 19h18'
}

export const $ = selector => document.querySelector(selector)
export function el(tag, className = '', text = '') {
  const node = document.createElement(tag)
  node.className = className
  node.textContent = text
  return node
}

export function icon(name) {
  const holder = el('i')
  // فقط مسیرهای ثابت بالا به SVG تبدیل می‌شوند.
  holder.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + paths[name] + '"/></svg>'
  return holder.firstChild
}
for (const node of document.querySelectorAll('[data-icon]')) node.prepend(icon(node.dataset.icon))

export async function api(path, method = 'GET', data) {
  let res
  try {
    res = await fetch('/api/' + path, {
      method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
    })
  } catch {
    throw Error('ارتباط با سرور برقرار نشد. دوباره تلاش کن.')
  }
  const result = await res.json()
  if (res.status === 401 && path !== 'login') location.replace('/login.html')
  if (!res.ok) throw Object.assign(Error(result.error), { status: res.status })
  return result
}
