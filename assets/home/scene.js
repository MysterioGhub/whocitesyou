// The scene: real HTML objects placed along a 30 day road. The camera and the objects move together, so every step ends in a still, readable picture.
(() => {
  const root = document.documentElement
  if (!root.classList.contains('js')) return
  const $ = (s, from = document) => from.querySelector(s)
  const $$ = (s, from = document) => [...from.querySelectorAll(s)]
  const film = $('#proof')
  const stage = $('.stage')
  const scene = $('#scene')
  const panels = $('.panels')
  const road = $('#road')
  const ctx = road.getContext('2d')
  const calm = matchMedia('(prefers-reduced-motion: reduce)')
  const slim = matchMedia('(max-width: 1080px)')
  const steps = $$('.panel')
  const LAST = steps.length - 1
  const HOLD = 6500
  root.style.setProperty('--hold', HOLD + 'ms')

  /* Lift the objects out of the text and into one shared world */
  const world = document.createElement('div')
  world.className = 'world'
  $$('.props .prop').forEach((el) => world.append(el))
  scene.append(world)
  const keys = ['q', 't0', 't1', 't2', 'wall', 'own', 'guides', 'page', 'pitch', 'facts', 'again']
  const el = Object.fromEntries(keys.map((k) => [k, $('#' + k)]))
  for (const box of $$('.rail, #approve, #play, [data-read]')) box.hidden = false
  const active = [['q', 't0', 't1', 't2'], [], ['wall'], ['own', 'guides'], ['page', 'facts'], ['page', 'pitch'], ['again']]

  const words = (from) => {
    const walk = document.createTreeWalker(from, NodeFilter.SHOW_TEXT)
    const texts = []
    while (walk.nextNode()) if (walk.currentNode.data.trim()) texts.push(walk.currentNode)
    return texts.flatMap((node) => {
      const spans = node.data.split(/(\s+)/).map((w) => {
        if (!w.trim()) return w
        const s = document.createElement('span')
        s.className = 'w'
        s.textContent = w
        return s
      })
      node.replaceWith(...spans)
      return spans.filter((s) => s.className)
    })
  }
  const written = words($('#page .now'))
  const timers = {}
  function type(name, list, ms, box, wait = 0) {
    cancelAnimationFrame(timers[name])
    box?.classList.toggle('writing', !calm.matches)
    if (calm.matches) return list.forEach((w) => w.classList.add('in'))
    list.forEach((w) => w.classList.remove('in'))
    let start
    let shown = 0
    const tick = (now) => {
      start ??= now + wait
      const to = Math.min(list.length, Math.ceil(((now - start) / ms) * list.length))
      while (shown < to) list[shown++].classList.add('in')
      if (shown < list.length) timers[name] = requestAnimationFrame(tick)
      else box?.classList.remove('writing')
    }
    timers[name] = requestAnimationFrame(tick)
  }

  /* Positions in em. y points down, z points at the visitor, one day is 9em of road. */
  let E = 16
  const day = [1, 2, 3, 5, 12, 19, 30]
  const D = (n) => -(n - 1) * 9
  const size = (o) => [o.offsetWidth / E, o.offsetHeight / E]
  const P = (x, y, z, more) => ({ x, y, z, rx: 0, ry: 0, s: 1, o: 1, ...more })
  // Puts objects under each other in the middle of the scene and returns their y positions.
  function stack(list, most, shift = 0) {
    const room = scene.clientHeight / E - 1
    const h = list.map((k) => size(el[k])[1])
    const sum = h.reduce((a, b) => a + b)
    const gap = Math.max(0.3, Math.min(most, (room - sum) / list.length))
    let y = -(sum + gap * (list.length - 1)) / 2 + shift
    return h.map((x) => ((y += x + gap), y - x / 2 - gap))
  }
  function poses(i) {
    const n = slim.matches
    const z = D(day[i])
    const at = {}
    const lean = n ? 4 : 5
    const cam = { x: 0, y: 0, z, rx: -lean, ry: 0 }
    // The camera looks down on the road, but whatever people read stands square to them, at its own size.
    const face = (x, y, more) => P(x, y, z + y * Math.tan((lean * Math.PI) / 180), { ...more, rx: lean + (more?.rx ?? 0) })

    // the question, and one slab for each assistant. A slab turns to show its score, and turns again to show its sources.
    const first = stack(['q', 't0', 't1', 't2'], n ? 0.7 : 1.1)
    const slab = (y, rx) => ({ ...face(0, y, { rx }), z: z - 0.7 + y * Math.tan((lean * Math.PI) / 180) })
    if (i < 2) {
      at.q = face(0, first[0])
      for (let t = 0; t < 3; t++) at['t' + t] = slab(first[t + 1], i * 180)
    } else {
      at.q = i === 6 ? face(0, 0) : P(0, i === 2 ? -14 : -30, z, { s: i === 2 ? 0.2 : 1, o: 0 })
      const why = stack(['t0', 'own', 't2', 'guides'], n ? 0.9 : 1.4)
      for (let t = 0; t < 3; t++)
        at['t' + t] =
          i === 2 ? P(13 + t * 3, -8, z, { s: 0.1, o: 0, rx: 270 })
          : i === 3 && t !== 1 ? slab(why[t], 360)
          : P(0, i === 3 ? 0 : 5, i === 3 ? z - 12 : z, { s: 0.25, o: 0, rx: 360 })
      if (i === 3) {
        at.own = face(0, why[1])
        at.guides = face(0, why[3])
      }
    }
    at.own ??= P(0, 0, D(5) + (i < 3 ? -14 : 10), { o: 0 })
    at.guides ??= P(0, 8, D(5) + (i < 3 ? -14 : 10), { o: 0 })
    at.wall = i === 2 ? face(0, 0) : P(0, 0, D(3) - (i < 2 ? 30 : 0), { o: 0 })
    const pair = i === 5 ? stack(['page', 'pitch'], n ? 1 : 1.6) : [0, 8]
    at.page =
      i < 4 ? P(n ? 0 : -7.75, 0, D(12) - 14, { o: 0 })
      : i === 4 ? face(n ? 0 : -7.75, 0)
      : i === 5 ? face(n ? 0 : -7, pair[0])
      : P(-26, -4, z - 30, { o: 0 })
    at.pitch = i === 5 ? face(n ? 0 : 7, pair[1]) : P(26, 8, D(19) + (i < 5 ? -20 : 20), { o: 0 })
    at.facts = i === 4 && !n ? face(12.75, (size(el.page)[1] - size(el.facts)[1]) / 2) : P(28, 8, D(12) + (i < 4 ? -20 : 15), { o: 0 })
    // On a phone the table says it is the same question, and needs the room.
    const last = n ? [0, 0] : stack(['q', 'again'], 1.6)
    if (i === 6) at.q = { ...face(0, last[0]), o: n ? 0 : 1 }
    at.again = i === 6 ? face(0, last[1]) : P(0, 0, D(30), { o: 0 })
    // Whatever is on show fits the scene, however long the visitor's own words are.
    const shown = keys.filter((k) => at[k].o > 0.5)
    const reach = Math.max(...shown.map((k) => Math.abs(at[k].y) + size(el[k])[1] / 2))
    const fits = Math.min(1, (scene.clientHeight / E / 2 - 0.45) / reach)
    if (fits < 1) for (const k of shown) Object.assign(at[k], { y: at[k].y * fits, s: at[k].s * fits, z: z + (at[k].z - z) * fits })
    return { cam, at }
  }

  /* Moving from one picture to the next */
  const NUM = ['x', 'y', 'z', 'rx', 'ry', 's', 'o']
  let now
  let from
  let goal
  let began = 0
  let span = 1
  let raf = 0
  let step = -1
  const clone = (a) => ({ cam: { ...a.cam }, at: Object.fromEntries(keys.map((k) => [k, { ...a.at[k] }])) })
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)
  const lerp = (a, b, t) => a + (b - a) * t

  function place() {
    for (const k of keys) {
      const p = now.at[k]
      const st = el[k].style
      const on = p.o > 0.01
      st.visibility = on ? 'visible' : 'hidden'
      if (!on) {
        st.opacity = 0
        continue
      }
      st.opacity = p.o > 0.995 ? '' : p.o
      st.transform = `translate(-50%,-50%) translate3d(${p.x}em,${p.y}em,${p.z}em) rotateY(${p.ry}deg) rotateX(${p.rx}deg) scale(${p.s})`
      // Safari can draw the side that faces away, so only the side facing the visitor is kept visible.
      if (k[0] === 't') el[k].classList.toggle('turned', Math.cos(((p.rx + now.cam.rx) * Math.PI) / 180) < 0)
    }
    const c = now.cam
    world.style.transform = `rotateX(${c.rx}deg) rotateY(${c.ry}deg) translate3d(${-c.x}em,${-c.y}em,${-c.z}em)`
    draw()
  }
  function frame(t) {
    raf = 0
    let busy = false
    if (goal) {
      const p = Math.min(1, (t - began) / span)
      const c = ease(p)
      for (const n in now.cam) now.cam[n] = lerp(from.cam[n], goal.cam[n], c)
      keys.forEach((k, i) => {
        const lag = k[0] === 't' ? 0.045 * +k[1] : 0
        const e = ease(Math.min(1, Math.max(0, (p - lag) / (1 - lag))))
        const a = from.at[k]
        const b = goal.at[k]
        for (const n of NUM) now.at[k][n] = lerp(a[n], b[n], e)
        // Things that join another object stay visible until they arrive. The rest leaves at once.
        if (a.o > b.o) now.at[k].o = b.s < 0.7 ? lerp(a.o, b.o, e ** 5) : lerp(a.o, b.o, Math.min(1, p * 3.2))
        else if (b.o > a.o) now.at[k].o = lerp(a.o, b.o, a.s < 0.7 ? Math.min(1, e * 7) : Math.min(1, Math.max(0, (p - 0.12) / 0.45)))
      })
      if (p < 1) busy = true
      else goal = undefined
    }
    place()
    if (busy) wake()
  }
  function wake() {
    raf ||= requestAnimationFrame(frame)
  }
  function move(to, ms) {
    if (!now || calm.matches || !ms) {
      now = clone(to)
      goal = undefined
      return place()
    }
    from = clone(now)
    goal = to
    began = performance.now()
    span = ms
    wake()
  }

  /* The road: 30 days, drawn through the same camera */
  let W = 0
  let H = 0
  let cx = 0
  let cy = 0
  function draw() {
    const c = now.cam
    const P0 = 100 * E
    const ax = ((c.rx) * Math.PI) / 180
    const ay = ((c.ry) * Math.PI) / 180
    const [sx, kx, sy, ky] = [Math.sin(ax), Math.cos(ax), Math.sin(ay), Math.cos(ay)]
    const project = (x, y, z) => {
      const X = (x - c.x) * E
      const Y = (y - c.y) * E
      const Z = (z - c.z) * E
      const x1 = X * ky + Z * sy
      const z1 = -X * sy + Z * ky
      const y2 = Y * kx - z1 * sx
      const z2 = Y * sx + z1 * kx
      if (z2 > P0 * 0.9) return
      const k = P0 / (P0 - z2)
      return [cx + x1 * k, cy + y2 * k, k]
    }
    const F = scene.clientHeight / E / 2 - 0.4
    const half = slim.matches ? 11.8 : 21
    ctx.clearRect(0, 0, W, H)
    const horizon = cy + P0 * Math.tan(ax)
    const g = ctx.createLinearGradient(0, horizon, 0, H)
    g.addColorStop(0, '#b9c9fa')
    g.addColorStop(0.25, '#a9bbf6')
    g.addColorStop(1, '#93a8f0')
    ctx.fillStyle = g
    ctx.fillRect(0, horizon, W, H - horizon)
    // daylight at the end of the road, brighter as the days pass
    const [vx, vy] = [cx - P0 * Math.tan(ay), horizon]
    const sun = ctx.createRadialGradient(vx, vy, 0, vx, vy, W * 0.5)
    const lit = 0.45 + 0.5 * Math.min(1, -c.z / 261)
    sun.addColorStop(0, `rgba(255,247,222,${lit})`)
    sun.addColorStop(0.35, `rgba(226,232,255,${lit * 0.55})`)
    sun.addColorStop(1, 'rgba(185,201,250,0)')
    ctx.fillStyle = sun
    ctx.fillRect(0, 0, W, H)
    const band = (z1, z2, x1, x2, fill) => {
      const a = [project(x1, F, z1), project(x2, F, z1), project(x2, F, z2), project(x1, F, z2)]
      if (a.some((p) => !p)) return
      ctx.fillStyle = fill
      ctx.beginPath()
      a.forEach((p, i) => ctx[i ? 'lineTo' : 'moveTo'](p[0], p[1]))
      ctx.fill()
    }
    const near = c.z + 60
    for (let n = 1; n <= 30; n++) {
      const z = D(n)
      if (z > near) continue
      const far = Math.min(1, Math.max(0, 1 - (c.z - z) / 190))
      if (far <= 0) continue
      const here = z >= c.z - 0.5
      band(z + 4.2, z - 4.2, -half, half, `rgba(255,255,255,${(here ? 0.34 : 0.13) * far})`)
      // the number of the day, lying on the road
      const text = dates ? dates(n) : String(n)
      for (const x of [-half + (dates ? 5.5 : 4), half - (dates ? 5.5 : 4)]) {
        const o = project(x, F, z)
        const u = project(x + 1, F, z)
        const v = project(x, F, z + 1)
        if (!o || !u || !v) continue
        ctx.save()
        ctx.setTransform(((u[0] - o[0]) * dpr) / 10, ((u[1] - o[1]) * dpr) / 10, ((v[0] - o[0]) * dpr) / 10, ((v[1] - o[1]) * dpr) / 10, o[0] * dpr, o[1] * dpr)
        ctx.fillStyle = `rgba(17,22,63,${(here ? 0.85 : 0.4) * far})`
        ctx.font = `700 ${dates ? 34 : 46}px Archivo, sans-serif`
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(text, 0, 0)
        ctx.restore()
      }
    }
    // threads from each assistant to the pages it showed
    if (step === 3) {
      const o = Math.min(1, Math.max(0, now.at.own.o * 2 - 1))
      for (const [slab, card, color] of [['t0', 'own', '42,54,201'], ['t2', 'guides', '207,49,16']]) {
        const items = [...el[card].querySelectorAll('li')].filter((li, _, all) => li.offsetWidth && li.offsetTop - all.find((x) => x.offsetWidth).offsetTop < 4)
        const [w, h] = size(el[card])
        const a = now.at[slab]
        const b = now.at[card]
        items.forEach((li, j) => {
          const x = (li.offsetLeft + li.offsetWidth / 2) / E - w / 2
          const p1 = project(a.x + ((j + 1) / (items.length + 1) - 0.5) * w * 0.9, a.y + size(el[slab])[1] / 2 - 1, a.z)
          const p2 = project(b.x + x, b.y - h / 2 + 0.2, b.z)
          if (!o || !p1 || !p2) return
          ctx.strokeStyle = yours() ? `rgba(90,105,187,${o})` : `rgba(${color},${o})`
          ctx.setLineDash(yours() ? [6, 5] : [])
          ctx.lineWidth = 0.14 * E
          ctx.beginPath()
          ctx.moveTo(p1[0], p1[1])
          ctx.bezierCurveTo(p1[0], (p1[1] + p2[1]) / 2, p2[0], (p1[1] + p2[1]) / 2, p2[0], p2[1])
          ctx.stroke()
        })
      }
      ctx.setLineDash([])
    }
    // soft shadows under whatever stands on the road
    for (const k of keys) {
      const p = now.at[k]
      if (p.o < 0.05) continue
      const o = project(p.x, F, p.z)
      if (!o) continue
      const w = (size(el[k])[0] / 2) * p.s * E * o[2] * 1.1
      const a = (0.3 * p.o) / (1 + Math.max(0, F - p.y - size(el[k])[1] / 2) / 14)
      ctx.save()
      ctx.translate(o[0], o[1])
      ctx.scale(1, 0.09)
      const s = ctx.createRadialGradient(0, 0, w * 0.2, 0, 0, w)
      s.addColorStop(0, `rgba(17,22,90,${a})`)
      s.addColorStop(1, 'rgba(17,22,90,0)')
      ctx.fillStyle = s
      ctx.beginPath()
      ctx.arc(0, 0, w, 0, 7)
      ctx.fill()
      ctx.restore()
    }
  }

  /* Steps */
  const yours = () => root.dataset.mode === 'yours'
  const state = $('#state')
  const approved = $('#approved')
  const approve = $('#approve')
  const label = () => (yours() ? 'Not written yet' : step === 5 ? 'Waiting for you' : 'Draft')
  function sign(yes) {
    el.page.classList.toggle('live', yes)
    approve.hidden = yes
    state.textContent = yes ? 'Approved' : label()
    approved.textContent = yes ? 'Approved. In your order we now publish it, or send you the files.' : 'Nothing goes live without your yes.'
  }
  approve.onclick = () => {
    sign(true)
    move(poses(step), 500)
  }
  function where() {
    const [name, date] = $('[data-go="' + step + '"]').children
    $('#where').replaceChildren(name.textContent, Object.assign(document.createElement('span'), { textContent: date.textContent }))
  }
  function set(i, quick) {
    if (i === step) return
    const old = step
    step = i
    stage.dataset.i = i
    stage.classList.toggle('deep', i > 1)
    steps.forEach((s, n) => s.toggleAttribute('data-on', n === i))
    $$('[data-go]').forEach((b, n) => {
      b.classList.toggle('done', n < i)
      n === i ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current')
    })
    where()
    $$('.tray li').forEach((li) => li.classList.toggle('got', i >= +li.dataset.from))
    el.page.classList.toggle('ask', i === 5)
    sign(false)
    if (i === 4 && old < 4) {
      written.forEach((w) => w.classList.remove('in'))
      setTimeout(() => step === 4 && type('page', written, 2200), quick || calm.matches ? 0 : 1100)
    } else if (i !== 4) {
      cancelAnimationFrame(timers.page)
      written.forEach((w) => w.classList.add('in'))
    }
    for (const k of keys) el[k].inert = !active[i].includes(k)
    move(poses(i), quick ? 0 : Math.abs(i - old) > 1 ? 2000 : 1400)
  }

  /* Scrolling chooses the step, and so do the buttons */
  const gap = () => (film.offsetHeight - stage.offsetHeight) / LAST
  const top = () => film.getBoundingClientRect().top + scrollY
  // On a phone the scene stays under the menu and the words scroll past below it.
  const under = () => header.offsetHeight + scene.offsetHeight
  const header = $('header')
  function read(quick) {
    let i = Math.round((scrollY - top()) / gap())
    if (slim.matches) {
      const line = under() + Math.min((innerHeight - under()) * 0.5, 160)
      i = steps.filter((s, n) => n && s.getBoundingClientRect().top < line).length
    }
    set(Math.min(LAST, Math.max(0, i)), quick === true)
  }
  function go(i) {
    const y = slim.matches ? (i ? steps[i].getBoundingClientRect().top + scrollY - under() : 0) : top() + i * gap()
    scrollTo({ top: Math.round(y), behavior: 'instant' })
    read()
  }
  addEventListener('scroll', read, { passive: true })
  $$('[data-go]').forEach((b) => (b.onclick = () => (stop(), go(+b.dataset.go))))

  let clock
  function stop() {
    clearTimeout(clock)
    clock = undefined
    root.classList.remove('playing')
    $('#toggle').setAttribute('aria-label', 'Play all steps')
  }
  function next() {
    if (step >= LAST) return stop()
    go(step + 1)
    if (step === 5) setTimeout(() => clock && step === 5 && !yours() && approve.onclick(), 3200)
    clock = setTimeout(next, HOLD)
  }
  function start() {
    if (step >= LAST) go(0)
    root.classList.add('playing')
    $('#toggle').setAttribute('aria-label', 'Pause')
    clock = setTimeout(next, step ? HOLD : 50)
  }
  $('#toggle').onclick = () => (clock ? stop() : start())
  for (const b of $$('#play, [data-play]'))
    b.onclick = () => {
      start()
      $('#toggle').focus({ preventScroll: true })
    }
  for (const e of ['wheel', 'touchmove']) addEventListener(e, () => clock && stop(), { passive: true })
  addEventListener('keydown', (e) => clock && /^(Arrow|Page|Home|End|Escape)/.test(e.key) && stop())

  for (const board of $$('.board'))
    $$('button', board).forEach(
      (b) =>
        (b.onclick = () => {
          $$('button', board).forEach((x) => x.setAttribute('aria-pressed', x === b))
          move(poses(step), 0)
        }),
    )

  const reader = $('#reader')
  $$('[data-read]').forEach(
    (b) =>
      (b.onclick = () => {
        stop()
        $('#reader-title').textContent = $('.top b', b.closest('.slab')).textContent + ', both answers'
        $('#reader-text').replaceChildren(...$(`.full[data-engine=${b.dataset.read}] div`).cloneNode(true).childNodes)
        reader.showModal()
        $('#reader-text').scrollTop = 0
      }),
  )
  for (const d of $$('dialog')) {
    $('[data-close]', d).onclick = () => d.close()
    d.onclick = (e) => void (e.target === d && d.close()) // returning false would cancel submits and links inside
  }

  let dpr = 1
  function fit() {
    const home = slim.matches ? scene : stage
    if (road.parentElement !== home) home.prepend(road)
    const box = scene.getBoundingClientRect()
    const base = home.getBoundingClientRect()
    E = slim.matches ? Math.min(box.width / 24.2, box.height / 25.5, 24) : Math.min(box.width / 44, box.height / 40.5)
    E = Math.floor(E * 4) / 4 // steps of a quarter pixel keep the text sharp
    scene.style.fontSize = E + 'px'
    dpr = Math.min(2, devicePixelRatio || 1)
    W = base.width
    H = base.height
    road.width = W * dpr
    road.height = H * dpr
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    cx = box.left - base.left + box.width / 2
    cy = box.top - base.top + box.height / 2
    if (step >= 0) move(poses(step), 0)
  }
  let dates
  window.WCY_SCENE = {
    stop,
    dates: (f) => (dates = f),
    // The switch between the example and the visitor's own job: the slabs turn over to their new side.
    changed() {
      sign(false)
      where()
      fit()
      if (step || calm.matches) return
      for (let t = 0; t < 3; t++) now.at['t' + t].rx -= 180 + t * 25
      move(poses(0), 1300)
    },
  }
  fit()
  read(true)
  new ResizeObserver(fit).observe(scene)
  document.fonts?.ready.then(fit)
})()
