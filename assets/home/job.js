// "Your company": turns what the visitor types into their own version of the scene. Everything is written with textContent and stays in this browser until they send the form.
(() => {
  const root = document.documentElement
  if (!root.classList.contains('js')) return
  const $ = (s, from = document) => from.querySelector(s)
  const $$ = (s, from = document) => [...from.querySelectorAll(s)]
  const Q = window.WCYQuestions
  const scene = window.WCY_SCENE
  const setup = $('#setup')
  const box = $('#setup-box')
  const slot = $('#slot')
  const status = $('#setup-status')
  const hint = status.textContent
  const field = (id) => $('#s-' + id)
  const form = $('#check form')
  const slim = matchMedia('(max-width: 1080px)')
  let job
  let mode = 'example'

  /* Dates. Day 1 is the start date and a workday. The audit takes 5 business days, counting day 1. */
  const input = $('#start-date')
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  const plus = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)
  const workday = (d) => plus(d, { 0: 1, 6: 2 }[d.getDay()] || 0)
  const today = new Date()
  let begin = plus(today, 7)
  begin = plus(begin, (8 - begin.getDay()) % 7)
  input.value = iso(begin)
  input.min = iso(plus(today, 1))
  const short = (d) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  const business = (n) => {
    let d = begin
    for (let i = 1; i < n; ) if ((d = plus(d, 1)).getDay() % 6) i++
    return d
  }
  const dates = {
    d1: () => short(begin),
    b5: () => 'By ' + short(business(5)),
    d8: () => {
      const [a, b] = [plus(begin, 7), plus(begin, 20)]
      return short(a) + ' to ' + (a.getMonth() === b.getMonth() ? b.getDate() : short(b))
    },
    d21: () => 'By ' + short(plus(begin, 20)),
    d30: () => short(plus(begin, 29)),
  }
  const stamps = $$('[data-when]').map((n) => ({ n, usual: n.textContent, code: n.dataset.when }))
  // Late in December a buyer already asks about next year.
  const year = today.getMonth() === 11 && today.getDate() > 14 ? today.getFullYear() + 1 : today.getFullYear()

  // Very long input is cut inside the objects. The questions, the wall and the form keep all of it.
  const cut = (s, n) => (s.length > n ? s.slice(0, n).replace(/\s+\S{0,15}$/, '') + '…' : s)

  function fill() {
    const yours = mode === 'yours'
    for (const s of stamps) s.n.textContent = yours ? dates[s.code]() : s.usual
    scene.dates(yours ? (n) => short(plus(begin, n - 1)) : undefined)
    const words = {
      company: job?.company ?? 'your company',
      tab: job?.company ?? 'Your company',
      q0: job?.questions[0].text ?? '',
      ask: cut(job?.questions[0].text ?? '', 80),
      q2: job?.questions[2].text ?? '',
      field: job ? [job.company, ...job.rivals, 'someone else'].join(', ').replace(/, ([^,]*)$/, ' or $1') : '',
    }
    for (const n of $$('[data-fill]')) n.textContent = n.dataset.fill === 'company' && !yours ? 'your company' : words[n.dataset.fill]
    $('#swap').textContent = yours ? 'beehiiv example' : 'Your company'
  }
  function draw() {
    $$('.yours.board button').forEach((b, i) => ($('.t', b).textContent = job.questions[i].text))
    $('#ideas').replaceChildren(
      ...[1, 0, 3].map((i) => {
        const li = document.createElement('li')
        li.textContent = job.questions[i].page
        return li
      }),
    )
  }

  /* The free check form fills itself in, until someone edits it */
  const given = {}
  function suggest(name, value) {
    const f = form.elements[name]
    if (f.value !== (given[name] ?? '')) return
    f.value = given[name] = value
  }
  function syncForm() {
    const three = job.questions.slice(0, 3).map((q) => q.text)
    window.WCY_NOTE = false // main.js stops writing its own example into the note
    suggest('company', job.company)
    suggest('category', job.product.text)
    suggest('website', job.site)
    suggest('note', 'Questions I would like you to ask:\n' + three.map((q, i) => `${i + 1}. ${q}`).join('\n') + (job.rivals.length ? `\n\nBuyers also look at: ${job.rivals.join(', ')}` : ''))
    $$('#preview li').forEach((li, i) => (li.textContent = three[i]))
  }

  /* One switch for the whole page */
  function apply(to) {
    // Keep the section someone is reading where it is while its words change.
    const anchor = scrollY > 200 && $$('main > section').reverse().find((s) => s.getBoundingClientRect().top < 160)
    const before = anchor && anchor.getBoundingClientRect().top
    mode = to
    root.dataset.mode = to
    $$('[data-mode-to]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.modeTo === to))
    fill()
    home()
    scene.changed()
    if (anchor && anchor.id !== 'proof') scrollBy({ top: anchor.getBoundingClientRect().top - before, behavior: 'instant' })
  }
  // The form lives on the first screen. On a phone, and once a plan exists, it opens in a box.
  function home() {
    const inside = slim.matches || mode === 'yours'
    const to = inside ? $('#setup-slot') : slot
    if (setup.parentElement !== to) to.append(setup)
    if (!inside && box.open) box.close()
    $('#open-setup').hidden = !inside
  }
  function ask() {
    scene.stop()
    home()
    if (setup.parentElement === slot) scrollTo({ top: 0, behavior: 'instant' })
    else if (!box.open) box.showModal()
    field('company').focus()
  }
  function change(to) {
    if (to === mode) return
    if (to === 'yours' && !job) return ask()
    scene.stop()
    apply(to)
  }
  $$('[data-mode-to]').forEach((b) => (b.onclick = () => change(b.dataset.modeTo)))
  $('#swap').onclick = () => change(mode === 'yours' ? 'example' : 'yours')
  $('#open-setup').onclick = ask
  $('[data-edit]').onclick = ask
  slim.addEventListener('change', home)

  setup.onsubmit = (event) => {
    event.preventDefault()
    const company = Q.name(field('company').value)
    const product = Q.product(field('product').value)
    const bad = !company.text ? ['company', 'Type your company name first.'] : product.error ? ['product', product.error] : null
    for (const id of ['company', 'product']) field(id).removeAttribute('aria-invalid')
    status.classList.toggle('error', !!bad)
    status.textContent = bad ? bad[1] : hint
    if (bad) {
      field(bad[0]).setAttribute('aria-invalid', 'true')
      return field(bad[0]).focus()
    }
    const rivals = Q.rivals([field('rival1').value, field('rival2').value], company.text)
    job = { company: company.text, site: company.site, product, rivals, questions: Q.questions(company.text, product, rivals, year) }
    draw()
    syncForm()
    if (box.open) box.close()
    scrollTo({ top: 0, behavior: 'instant' })
    apply('yours')
    $('[data-play]').focus({ preventScroll: true })
  }
  input.onchange = () => {
    const [y, m, d] = input.value.split('-').map(Number)
    if (!y || y < 2020 || y > 2100) return
    const wanted = new Date(y, m - 1, d)
    begin = workday(wanted)
    $('#date-status').textContent = iso(begin) === iso(wanted) ? 'An example date. We agree the real one after payment.' : 'Moved to Monday. We start on a workday.'
    input.value = iso(begin)
    fill()
    scene.changed()
  }

  setup.hidden = false
  $('.switch').hidden = false
  home()
  fill()
})()
