// Menu, contact address, plan links and the free check form.
(() => {
  const $ = (s) => document.querySelector(s)
  const { formEndpoint, contactEmail } = window.WCY
  document.querySelectorAll('[data-email]').forEach((a) => {
    a.href = 'mailto:' + contactEmail
    a.textContent = contactEmail
  })

  const menu = $('#menu')
  const nav = $('#links')
  menu.hidden = !document.documentElement.classList.contains('js')
  const expand = (open) => {
    menu.setAttribute('aria-expanded', open)
    menu.textContent = open ? 'Close' : 'Menu'
    nav.classList.toggle('open', open)
  }
  menu.onclick = () => expand(!nav.classList.contains('open'))
  nav.onclick = () => expand(false)
  document.addEventListener('click', (e) => nav.classList.contains('open') && !e.target.closest('header') && expand(false))
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.classList.contains('open')) {
      expand(false)
      menu.focus()
    }
  })

  const form = $('#check form')
  form.action = formEndpoint
  const choice = new URLSearchParams(location.search).get('plan')
  if ([...form.elements.plan.options].some((o) => o.value === choice)) form.elements.plan.value = choice
  document.querySelectorAll('[data-free]').forEach((a) => (a.onclick = () => void (form.elements.plan.value = 'free')))

  // Only replace our own suggestion. Once someone edits or clears the note it belongs to them.
  let suggested = ''
  const tidy = (s) => (/^[A-Z][a-z]/.test(s) && !/ [A-Z]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s)
  form.elements.category.oninput = () => {
    const raw = form.elements.category.value.trim()
    const { note } = form.elements
    if (window.WCY_NOTE === false) return // job.js fills the form from the visitor's own plan
    if (note.value === suggested) note.value = suggested = raw ? `What is the best ${raw} for a small team?` : ''
    const what = tidy(raw || 'payroll software')
    const examples = [`What is the best ${what} for a small team?`, `What are the main options for ${what}, and how do they compare?`, `What should I look for when choosing ${what}?`]
    document.querySelectorAll('#preview li').forEach((li, i) => (li.textContent = examples[i]))
  }

  if (!form.action.startsWith('https://formsubmit.co/') || !window.fetch || typeof AbortController === 'undefined') return
  const button = form.querySelector('button')
  const status = form.querySelector('[role]')
  form.onsubmit = async (event) => {
    event.preventDefault()
    if (button.disabled) return
    button.disabled = true
    status.textContent = 'Sending…'
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 45000)
    try {
      const response = await fetch(form.action.replace('formsubmit.co/', 'formsubmit.co/ajax/'), {
        method: 'POST',
        body: new FormData(form),
        headers: { Accept: 'application/json' },
        signal: controller.signal,
      })
      const result = response.ok && String((await response.json()).success)
      if (result === 'false') {
        button.disabled = false
        status.textContent = 'This did not send. Please email ' + contactEmail + ' instead.'
        return
      }
      if (result !== 'true') throw Error()
    } catch {
      // submit() skips this handler. Keep the button locked while the page changes.
      status.textContent = 'Sending through the standard form…'
      try {
        HTMLFormElement.prototype.submit.call(form)
      } catch {
        form.onsubmit = null
        button.disabled = false
        status.textContent = 'Please try again or email ' + contactEmail + '.'
      }
      return
    } finally {
      clearTimeout(timer)
    }
    form.classList.add('sent')
    status.textContent = 'Request sent. Thank you! We’ll follow up by email.'
    setTimeout(() => location.assign('thanks.html'), 2500)
    $('.finish').scrollIntoView({ block: 'center' })
  }
})()

// On a phone only the first answer starts open.
if (matchMedia('(max-width: 600px)').matches) document.querySelector('.faq + .faq details').open = false
