import { toastModule } from './vendor-toast.mjs'

function searchModule(source, excerpt) {
  const section = (start, end) => excerpt(source, start, end)
  const advance = section('    const advance =', '    let done =')

  return `
import { stepSpring } from './engine'
import { onFrames } from './glass-accordion-motion'
const HEIGHT = 48
${section('export const SEARCH =', '// A flowing placeholder')}
export function mountSearch(el, inside, body) {
  const time = SEARCH
  const spring = { x: HEIGHT, v: 0 }
  let goal = HEIGHT
  let open = false
  const land = () => {
    spring.x = goal
    spring.v = 0
    delete el.dataset.glassResizing
    el.style.height = inside.style.height = goal + 'px'
    el.dispatchEvent(new Event('glass-measure'))
    body.hidden = !open
  }
${advance}
  const frames = onFrames(advance)
  const update = (next) => {
    open = next
    if (open) body.hidden = false
    const target = HEIGHT + (open ? body.offsetHeight : 0)
    if (target === goal) return
    goal = target
    if (matchMedia('(prefers-reduced-motion: reduce)').matches ||
        (open && Math.abs(spring.v) <= 0.5 && spring.x > HEIGHT + 0.5)) {
      frames.stop()
      land()
    } else {
      el.dataset.glassResizing = ''
      frames.run()
    }
  }
  const resize = new ResizeObserver(() => update(open))
  resize.observe(body)
  land()
  return {
    update,
    dispose() {
      resize.disconnect()
      frames.stop()
    },
  }
}
`
}

function accordionModule(source, excerpt) {
  const section = (start, end) => excerpt(source, start, end)

  return `
import { getGlassEngine } from './engine'
import { lightGlass } from './glass-layer'
${section('const MORPH =', "/**\n * The accordion's own glass")}
const TILES = '[data-glass-accordion-item]'
const PILLS = TILES
${section('const px =', '// ── The parts')
  .replace('function onFrames(', 'export function onFrames(')
  .replace("?.querySelector('button')?.focus", "?.querySelector('summary')?.focus")
  .replace(
    "([...root.children] as HTMLElement[]).filter((el) => el.hasAttribute('data-glass-accordion-item'))",
    "[...root.querySelectorAll(TILES)].filter((el) => el.closest('[data-glass-accordion]') === root)",
  )
  .replace(
    "([...host.children] as HTMLElement[]).find((el) => el.hasAttribute('data-glass-accordion-panel'))",
    "host.querySelector(':scope > [data-glass-accordion-clip] > [data-glass-accordion-panel]')",
  )}
export function mountAccordion(root, variant) {
  const branch = variant === 'pills' ? bindPills(root, () => {}, () => false)
    : bindTiles(root, () => ({ k: STIFFNESS, c: DAMPING.bounce }))
  return branch
}
`
}

function dateModule(source, excerpt) {
  const section = (start, end) => excerpt(source, start, end)
  const wheel = section('    const onWheel', "    node.addEventListener('wheel'")
    .replaceAll('reels.reels.get(segment.type)', 'reel')
    .replace('!reel || disabled || readOnly', 'disabled')
    .replaceAll('spec.', 'reel.spec.')
  const gestures = section('  const rowPx =', '  // Keys the reel')
    .replaceAll('PointerEvent<HTMLDivElement>', 'PointerEvent')
    .replaceAll('    const reel = reels.reels.get(segment.type)\n', '')
    .replace('!reel || disabled || e.button !== 0', 'reel.drag || disabled || e.button !== 0')
    .replace(
      section(
        '    const input = e.currentTarget.querySelector',
        '    e.currentTarget.setPointerCapture',
      ),
      '    node.focus({ preventScroll: true })\n',
    )
    .replaceAll("e.currentTarget.closest('[data-slot]')?", 'node')
    .replace(
      '    if (!past && Math.abs(v) > 0.5) {',
      "    if (!past && e.type === 'pointerup' && Math.abs(v) > 0.5) {",
    )

  return `
import { rubberBand, stepSpring } from './engine'
${section('export const DATE_REEL', '/** Calls')}
${section('const mod =', 'const pad2')}
${section('const index =', '/** The ISO value')}
${section('class Reels', '/** The names of a type')}
export function mountDateWheel(node, drum, lens, spec, value, disabled, commit) {
  const reels = new Reels()
  const media = matchMedia('(prefers-reduced-motion: reduce)')
  const at = index(spec, value)
  const reel = {
    spec,
    pos: at,
    target: at,
    value,
    motion: 'rest',
    spring: { x: at, v: 0 },
    pace: DATE_REEL.spring,
    rate: DATE_REEL.friction,
    wait: 0,
    commit: false,
    wheelTarget: at,
    wheelIdle: 0,
    drag: null,
    el: node,
    drum: [...drum.children],
    lens: [...lens.children],
    shown: [],
  }
  reels.reduced = media.matches
  reels.reels.set(spec.type, reel)
  reels.commit = (_type, next) => {
    if (!commit(next)) update(reel.spec, value, disabled)
  }
  const onReduced = () => { reels.reduced = media.matches; reels.wake() }
  const onKey = () => { reels.keyAt = performance.now() }
${wheel}
${gestures}
  const listeners = {
    wheel: onWheel,
    keydown: onKey,
    pointerdown: onPointerDown,
    pointermove: onPointerMove,
    pointerup: onPointerUp,
    pointercancel: onPointerUp,
    lostpointercapture: onPointerUp,
  }
  for (const [event, listener] of Object.entries(listeners)) node.addEventListener(event, listener, { passive: false })
  media.addEventListener('change', onReduced)
  reels.draw(reel)

  function update(next, wanted, inactive) {
    disabled = inactive
    value = wanted
    const old = reel.spec
    reel.spec = next
    reel.shown = []
    const want = index(next, value)
    const current = next.cyclic ? mod(reel.target, next.count) : reel.target
    if (old.min !== next.min || old.step !== next.step) {
      reel.pos = reel.target = reel.spring.x = want
    } else if (want !== current && reel.motion !== 'drag') {
      let target = want
      if (next.cyclic) {
        let distance = mod(want - current, next.count)
        if (distance > next.count / 2) distance -= next.count
        target = reel.target + distance
      }
      const pace = performance.now() - reels.keyAt < 250 ? DATE_REEL.spring : DATE_REEL.set
      reels.settle(reel, target, { pace })
    }
    reel.value = value
    reels.draw(reel)
  }

  return {
    update,
    dispose() {
      media.removeEventListener('change', onReduced)
      for (const [event, listener] of Object.entries(listeners)) node.removeEventListener(event, listener)
      reels.stop()
    },
  }
}
`
}

async function vendorCarousel(source, write, excerpt) {
  const constants = excerpt(source, 'export const CAROUSEL =', 'export type GlassCarouselProps')
  const bend = excerpt(source, 'const BENT =', 'export function GlassCarouselSlides')

  await write(
    'glass-carousel-bend',
    `
import { drawDom } from './dom-snapshot'
${constants}
${bend}
export function mountBend(frame, viewport, row) {
  const canvases = Array.from(frame.querySelectorAll(':scope > [data-glass-carousel-glass]'))
  let pending = 0
  const queue = () => {
    if (!pending) pending = requestAnimationFrame(draw)
  }
  const glass = createBend(frame, viewport, canvases, () => ({ bend: CAROUSEL.bend, soft: null }), queue, false)
  const refresh = () => {
    glass?.retake()
    queue()
  }
  function draw() {
    if (pending) cancelAnimationFrame(pending)
    pending = 0
    const items = Array.from(row.children)
    const box = viewport.getBoundingClientRect()
    const middle = box.left + box.width / 2
    const gap = parseFloat(getComputedStyle(row).columnGap) || 0
    const slides = items.map((item) => {
      const r = item.getBoundingClientRect()
      const far = Math.min(1, Math.abs((r.left + r.width / 2 - middle) / (r.width + gap || 1)))
      return { x: r.left, y: r.top, w: r.width, h: r.height,
        scale: 1 - (1 - CAROUSEL.scale) * far,
        opacity: 1 - (1 - CAROUSEL.dim) * far }
    })
    items.forEach((item, index) => {
      const face = item.firstElementChild
      face.style.scale = slides[index].scale.toFixed(4)
      face.style.opacity = slides[index].opacity.toFixed(4)
    })
    glass?.draw(items, slides)
  }
  const size = new ResizeObserver(refresh)
  size.observe(viewport)
  size.observe(row)
  const changes = new MutationObserver(refresh)
  changes.observe(row, { childList: true, subtree: true, characterData: true })
  document.fonts?.addEventListener('loadingdone', refresh)
  draw()
  return {
    draw,
    dispose() {
      if (pending) cancelAnimationFrame(pending)
      size.disconnect()
      changes.disconnect()
      document.fonts?.removeEventListener('loadingdone', refresh)
      glass?.remove()
    },
  }
}
`,
  )
}

function carouselModule(source, excerpt) {
  const pace = excerpt(source, '  glide:', ',\n').trim()
  const ease = excerpt(source, '    const ease =', '    /** Works out this frame')

  return `
import { stepSpring } from './engine'
import { onFrames } from './glass-accordion-motion'
import { mountBend } from './glass-carousel-bend'
const CAROUSEL = { ${pace} }
${ease}
export function mountCarousel(viewport, row, initial, choose, bend) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const spring = { x: initial, v: 0 }
  let target = initial
  let fromDrag = false
  let drag = null
  let count = row.children.length
  let edge = bend ? mountBend(viewport.parentElement, viewport, row) : null
  const stride = () => (row.firstElementChild?.getBoundingClientRect().width ?? 0) + (parseFloat(getComputedStyle(row).columnGap) || 0)
  const paint = () => {
    // The reference rests at the browser's whole-pixel scroll position.
    const atRest = spring.x === target && !drag
    const shift = 'calc(-1 * ' + spring.x + ' * var(--lg-carousel-stride))'
    row.style.translate = !bend ? -100 * spring.x + '%' : atRest ? 'round(' + shift + ', 1px)' : shift
    edge?.draw()
  }
  const frames = onFrames((dt) => {
    if (reduced.matches) spring.x = target
    else if (fromDrag) stepSpring(spring, target, { omega: 18.5, zeta: 1 }, dt)
    else {
      const [gap, speed] = ease(spring.x - target, spring.v, dt)
      spring.x = target + gap
      spring.v = speed
    }
    const moving = Math.abs(spring.x - target) > 0.0005 || Math.abs(spring.v) > 0.002
    if (!moving) {
      spring.x = target
      spring.v = 0
    }
    paint()
    return moving
  })
  const onDown = (event) => {
    if (event.button !== 0 || drag || count < 2) return
    drag = { id: event.pointerId, x: event.clientX, start: spring.x, moved: false }
  }
  const onMove = (event) => {
    if (event.pointerId !== drag?.id) return
    const dx = event.clientX - drag.x
    if (!drag.moved) {
      if (Math.abs(dx) < 5) return
      drag.start = spring.x
      drag.moved = true
      frames.stop()
      viewport.setPointerCapture(event.pointerId)
      viewport.dataset.dragging = ''
    }
    spring.x = Math.min(count - 1, Math.max(0, drag.start - dx / (bend ? stride() : viewport.clientWidth)))
    spring.v = 0
    paint()
  }
  const onUp = (event) => {
    if (event.pointerId !== drag?.id) return
    const moved = drag.moved
    drag = null
    delete viewport.dataset.dragging
    if (!moved) return
    if (event.type === 'pointerup') {
      target = Math.round(spring.x)
      choose(target)
    }
    fromDrag = true
    frames.run()
  }
  const listeners = {
    pointerdown: onDown, pointermove: onMove, pointerup: onUp,
    pointercancel: onUp, lostpointercapture: onUp, pointerleave: onUp,
  }
  for (const [event, listener] of Object.entries(listeners)) viewport.addEventListener(event, listener)
  paint()
  return {
    update(next, total, bent) {
      count = total
      if (bent !== bend) {
        edge?.dispose()
        bend = bent
        edge = bend ? mountBend(viewport.parentElement, viewport, row) : null
        if (!bend) for (const item of row.children) {
          item.firstElementChild.style.scale = ''
          item.firstElementChild.style.opacity = ''
        }
        paint()
      }
      if (next === target) return
      target = next
      fromDrag = false
      frames.run()
    },
    dispose() {
      frames.stop()
      edge?.dispose()
      for (const [event, listener] of Object.entries(listeners)) viewport.removeEventListener(event, listener)
    },
  }
}
`
}

export async function vendorLayout(read, write, excerpt) {
  const carousel = await read('glass-carousel.tsx')

  await vendorCarousel(carousel, write, excerpt)
  await Promise.all(
    [
      ['glass-accordion', accordionModule],
      ['glass-search', searchModule],
      ['glass-date-reel', dateModule],
      ['glass-carousel', carouselModule],
      ['glass-toast', toastModule],
    ].map(async ([name, build]) =>
      write(name + '-motion', build(await read(name + '.tsx'), excerpt)),
    ),
  )
}
