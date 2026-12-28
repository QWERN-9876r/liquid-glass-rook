export function toastModule(source, excerpt) {
  return `
import { canGather, gatherPage, GATHER } from './glass-gather'
import { followGlass } from './glass-layer'
${excerpt(source, 'const TINT =', '/**\n * The toasts travel')}
export const toastOptics = { ...OPTICS, dark: DARK }
export { TINT as toastTint, BLUR as toastBlur }
${excerpt(source, 'export const HAZE', '/**\n * A toast comes up')}
${excerpt(source, 'export const ARRIVE =', '// The look before the glass')}
export function mountToastStack(region, list) {
  const bodies = new Set()
  const head = region.querySelector('.lg-toast-head')
  const frost = document.createElement('span')
  frost.className = 'lg-toast-haze'
  frost.setAttribute('aria-hidden', 'true')
  head.prepend(frost)
  const haze = () => {
    const box = head.getBoundingClientRect()
    const left = Math.max(0, Math.ceil(HAZE.x - box.left))
    const right = Math.max(0, Math.ceil(HAZE.x - (document.documentElement.clientWidth - box.right)))
    Object.assign(frost.style, { top: -HAZE.top + 'px', bottom: -HAZE.bottom + 'px',
      left: left - HAZE.x + 'px', right: right - HAZE.x + 'px' })
    hazeLayers(10.25, { left, right }).forEach((layer, index) => {
      const node = frost.children[index] ?? frost.appendChild(document.createElement('span'))
      node.style.backdropFilter = layer.blur
      node.style.maskImage = layer.mask
    })
  }
  window.addEventListener('resize', haze)
  haze()
  const set = (target, name, value) => {
    if (target.style.getPropertyValue(name) !== value) target.style.setProperty(name, value)
  }
  const layout = () => {
    const items = Array.from(list.children)
    const live = items.filter((item) => !item.hasAttribute('data-leaving'))
    const count = live.length
    let offset = 0
    let front = 0
    for (const [index, host] of live.entries()) {
      const body = host.querySelector('.lg-toast-body')
      const border = getComputedStyle(host)
      const height = (body ? parseFloat(getComputedStyle(body).height) || 0 : 0) +
        (parseFloat(border.borderTopWidth) || 0) + (parseFloat(border.borderBottomWidth) || 0)
      if (index === 0) front = height
      set(host, '--toast-height', height + 'px')
      set(host, '--toast-index', String(index))
      set(host, '--toast-count', String(count))
      set(host, '--toast-front-height', front + 'px')
      set(host, '--toast-offset', offset + 'px')
      host.toggleAttribute('data-front', index === 0)
      offset += height
    }
    live.forEach((host) => set(host, '--toast-stack-height', offset + 'px'))
    set(region, '--toast-front-height', front + 'px')
    set(region, '--toast-stack-height', offset + 'px')
    set(region, '--toast-count', String(count))
    if (count > 1) set(region, '--lg-toast-lift', -(offset + (count - 1) * 10 + 10) + 'px')
    for (const body of bodies) {
      if (list.contains(body)) continue
      sizes.unobserve(body)
      bodies.delete(body)
    }
    for (const host of items) {
      const body = host.querySelector('.lg-toast-body')
      if (!body || bodies.has(body)) continue
      bodies.add(body)
      sizes.observe(body)
    }
  }
  const sizes = new ResizeObserver(layout)
  const changes = new MutationObserver(layout)
  changes.observe(list, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-leaving'] })
  const follow = () => followGlass(region)
  region.addEventListener('transitionrun', follow)
  layout()
  return () => {
    window.removeEventListener('resize', haze)
    region.removeEventListener('transitionrun', follow)
    changes.disconnect()
    sizes.disconnect()
  }
}
export function mountToast(host) {
  const region = host.closest('.lg-toaster')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const met = !!region && host.parentElement?.firstElementChild === host && canGather()
  const wait = met ? LEAD + Math.round(GATHER.in * ARRIVE.wait) : 0
  const spring = springEasing(ARRIVE)
  const grow = reduced.matches ? 1 : ARRIVE.from
  const fade = reduced.matches ? 150 : 200
  const timing = { fill: 'backwards' }
  const reveal = host.animate({ opacity: [0, 1] }, { ...timing, delay: reduced.matches ? 0 : wait, duration: fade, easing: 'ease-out' })
  const swell = reduced.matches ? null : host.animate({ scale: [grow, 1] }, { ...timing, delay: wait, duration: 1000 * spring.time, easing: spring.easing })
  followGlass(host)
  const begin = met ? setTimeout(() => {
    if (!host.isConnected || host.hasAttribute('data-leaving')) return
    const box = host.getBoundingClientRect()
    gatherPage({ x: box.left + box.width / 2, y: box.top + box.height / 2 }, { skip: (el) => el === region, haze: ARRIVE.haze })
  }, LEAD) : 0
  const away = () => {
    if (host.parentElement?.firstElementChild !== host) swell?.cancel()
    if (!host.hasAttribute('data-leaving')) return
    swell?.cancel()
    reveal.cancel()
    followGlass(host)
  }
  const observer = new MutationObserver(away)
  observer.observe(host, { attributes: true, attributeFilter: ['data-leaving', 'data-front'] })
  return () => {
    clearTimeout(begin)
    observer.disconnect()
    reveal.cancel()
    swell?.cancel()
  }
}
`
}
