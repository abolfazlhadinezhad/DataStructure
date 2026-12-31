import { $, api, icon } from './common.js'

const form = $('form')
const error = $('[role=alert]')
for (const toggle of form.querySelectorAll('button[type=button]')) {
  const input = toggle.previousElementSibling
  const label = toggle.getAttribute('aria-label')
  toggle.onclick = () => {
    const visible = input.type === 'text'
    input.type = visible ? 'password' : 'text'
    toggle.replaceChildren(icon(visible ? 'eye' : 'hidden'))
    toggle.setAttribute('aria-label', visible ? label : label.replace('نمایش', 'پنهان کردن'))
  }
}

form.onsubmit = async event => {
  event.preventDefault()
  const data = Object.fromEntries(new FormData(form))
  const submit = $('button[type=submit]')
  error.textContent = ''
  try {
    if (Object.values(data).some(value => !value.trim())) throw Error('همهٔ فیلدها را پر کن.')
    if (form.id === 'register' && data.password !== data.confirm) throw Error('رمز عبور و تکرار آن یکسان نیستند.')
    delete data.confirm
    submit.disabled = true
    if (form.id === 'register') await api('register', 'POST', data)
    await api('login', 'POST', { username: data.username, password: data.password })
    location.replace('/')
  } catch (err) {
    error.textContent = err.message
    submit.disabled = false
  }
}
