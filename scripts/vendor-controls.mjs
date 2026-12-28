const canvasHost = `
import { getGlassRuntime } from './control-runtime'

export function attachCanvas(canvas, spec) {
  let stopped = false
  let view
  let frame = 0

  getGlassRuntime().then((runtime) => {
    if (!stopped) return runtime.createView(canvas, spec)
  }).then((handle) => {
    if (!handle) return
    if (stopped) handle.dispose()
    else {
      view = handle
      frame = requestAnimationFrame(() => { canvas.parentElement.dataset.glassControlReady = '' })
    }
  }).catch(() => {
    // When WebGL is unavailable the native control keeps its CSS presentation.
  })

  return {
    wake() { view?.invalidate() },
    dispose() {
      stopped = true
      cancelAnimationFrame(frame)
      view?.dispose()
      if (canvas.parentElement) delete canvas.parentElement.dataset.glassControlReady
    },
  }
}

export function placeCanvas(canvas, width, height, left, top) {
  Object.assign(canvas.style, {
    width: width + 'px',
    height: height + 'px',
    left: left + 'px',
    top: top + 'px',
  })
}
`

function switchModule(section) {
  const spec = section('    width: (TRACK.w', '\n  })')
  const gestures = section('  const localX', '\n  const control =')
    .replaceAll('PointerEvent<HTMLButtonElement>', 'PointerEvent')
    .replaceAll('if (disabled ||', 'if (input.disabled ||')
    .replaceAll('startPos: on ?', 'startPos: input.checked ?')
    .replaceAll('!d.moved ? !on', '!d.moved ? !input.checked')
    .replace("if (e.type === 'pointercancel')", "if (e.type !== 'pointerup')")
    .replace(
      '    pointerToggled.current = true\n    setOn(next)',
      '    suppressNextClick()\n    setOn(next)',
    )

  return `
import { drawTrack, scaleOptics } from './control-draw'
import { PRESS, pressedLens, saturate, sliderOptics, stepSpring } from './control-physics'
import { attachCanvas, placeCanvas } from './control-canvas'
${section('const TRACK =', 'export function Switch')}

export function mountSwitch(input, canvas, setOn) {
  const sim = { current: { pos: { x: input.checked ? 1 : 0, v: 0 }, press: { x: 0, v: 0 }, pressed: false, dragPos: null } }
  const drag = { current: null }
  let size = 'md'
  let timer = 0
  let pointerToggled = false
  const suspendClick = (event) => {
    if (pointerToggled) event.preventDefault()
    pointerToggled = false
  }
  const suppressNextClick = () => {
    clearTimeout(timer)
    pointerToggled = true
    timer = setTimeout(() => { pointerToggled = false }, 0)
  }
  const spec = () => {
    const on = input.checked
    const unit = (heights[size] ?? heights.lg) / TRACK.h
    const w = TRACK.w * unit
    const h = TRACK.h * unit
    const travel = TRACK.w - KNOB.w - PAD * 2
    const lensScale = 1.55, refraction = 26, knobBounce = 0.3, color = undefined
    return {
${spec}
    }
  }
  const motion = attachCanvas(canvas, spec)
  const travel = TRACK.w - KNOB.w - PAD * 2
  let unit = heights.md / TRACK.h

${gestures}

  const inputHandlers = {
    pointerdown: onPointerDown,
    pointermove: onPointerMove,
    pointerup: onPointerUp,
    pointercancel: onPointerUp,
    lostpointercapture: onPointerUp,
  }
  const setup = Object.entries(inputHandlers).map(([event, handler]) => {
    const listen = (e) => { handler(e); motion.wake() }
    input.addEventListener(event, listen)
    return () => input.removeEventListener(event, listen)
  })
  input.addEventListener('click', suspendClick)
  const update = (next) => {
    size = next
    unit = (heights[size] ?? heights.lg) / TRACK.h
    const host = canvas.parentElement
    const { width, height } = spec()
    host.style.width = TRACK.w * unit + 'px'
    host.style.height = TRACK.h * unit + 'px'
    placeCanvas(canvas, width, height, -MARGIN.x * unit, -MARGIN.top * unit)
    motion.wake()
  }
  update(size)
  return {
    update,
    dispose() {
      clearTimeout(timer)
      setup.forEach((remove) => remove())
      input.removeEventListener('click', suspendClick)
      motion.dispose()
    },
  }
}
`
}

function rangeModule(section) {
  const optics = section('  const scale =', '  const { canvasRef }')
  const spec = section('    width: areaW', '\n  })')
  const gestures = section('  const localX', '\n  return (')
    .replaceAll('PointerEvent<HTMLDivElement>', 'PointerEvent')
    .replace(
      'if (e.button !== 0 || drag.current)',
      'if (input.disabled || e.button !== 0 || drag.current)',
    )
    .replace(
      '    const { lens, x: gx } = glassCenter()',
      '    const { lens, x: gx } = frame().glassCenter()',
    )
    .replace('    let start = fraction', '    let start = valueFraction()')
    .replace('before: current', 'before: input.valueAsNumber')
    .replace("e.type === 'pointercancel'", "e.type !== 'pointerup'")
    .replace(
      '    e.preventDefault()',
      '    input.focus({ preventScroll: true })\n    e.preventDefault()',
    )

  return `
import { drawTrack, scaleOptics } from './control-draw'
import { PRESS, pressedLens, sliderOptics, stepSpring, saturate } from './control-physics'
import { attachCanvas, placeCanvas } from './control-canvas'
${section('const TRACK =', 'export function RangeSlider')}

export function mountRange(input, canvas) {
  const host = canvas.parentElement
  const limits = () => [Number(input.min || 0), Number(input.max || 100)]
  const valueFraction = () => {
    const [min, max] = limits()
    return max > min ? saturate((input.valueAsNumber - min) / (max - min)) : 0
  }
  const setCurrent = (next) => {
    const previous = input.value
    input.valueAsNumber = next
    if (previous !== input.value) input.dispatchEvent(new Event('input', { bubbles: true }))
  }
  const setFraction = (fraction) => {
    const [min, max] = limits()
    setCurrent(min + saturate(fraction) * (max - min))
  }
  const sim = { current: { value: { x: valueFraction(), v: 0 }, press: { x: 0, v: 0 }, stretch: 0, pressed: false } }
  const drag = { current: null }
  let areaW = host.clientWidth
  let unit = trackHeights.md / TRACK
  let rtl = false

  const frame = () => {
    const length = Math.max(areaW / unit, 1)
    const fraction = valueFraction()
    const lensScale = 1, restFrost = 1, refraction = 37, dispersion = 0.12, rimIntensity = 0.55
    const magnification = 0, motionStretch = 3, motionSmoothing = 30, color = undefined
    const pressSpeed = PRESS.omega, pressBounce = 1 - PRESS.zeta
${optics}
    return {
      glassCenter,
${spec}
    }
  }
  const motion = attachCanvas(canvas, frame)

${gestures.replace(
  'e.clientX - e.currentTarget.getBoundingClientRect().left',
  'rtl ? e.currentTarget.getBoundingClientRect().right - e.clientX : e.clientX - e.currentTarget.getBoundingClientRect().left',
)}

  const listeners = {
    pointerdown: onPointerDown,
    pointermove: onPointerMove,
    pointerup: onPointerUp,
    pointercancel: onPointerUp,
    lostpointercapture: onPointerUp,
  }
  const remove = Object.entries(listeners).map(([event, handler]) => {
    const listen = (e) => { handler(e); motion.wake() }
    input.addEventListener(event, listen)
    return () => input.removeEventListener(event, listen)
  })
  const resize = () => {
    areaW = host.clientWidth
    rtl = getComputedStyle(host).direction === 'rtl'
    const { width, height } = frame()
    placeCanvas(canvas, width, height, -MARGIN.x * unit, host.clientHeight / 2 - MARGIN.top * unit)
    motion.wake()
  }
  const observer = new ResizeObserver(resize)
  observer.observe(host)
  return {
    update(size) {
      unit = trackHeights[size] / TRACK
      host.style.height = REST.h * unit + 8 + 'px'
      resize()
    },
    dispose() {
      remove.forEach((stop) => stop())
      observer.disconnect()
      motion.dispose()
    },
  }
}
`
}

function checkboxModule(section) {
  const spec = section('    ...size,', '\n  })')
  const mark = section('    drawMark(ctx', '\n  })')

  return `
import { roundRect, scaleOptics } from './control-draw'
import { PRESS, pressedLens, saturate, sliderOptics, stepSpring } from './control-physics'
import { attachCanvas, placeCanvas } from './control-canvas'
${section('const boxSizes', '/** Shared by Checkbox')}

export function mountCheckbox(input, canvas) {
  let sizeName = 'md'
  let down = false
  const color = undefined, swell = 1.18, radius = 30
  const pressed = () => down
  const sim = { current: { fill: { x: input.checked ? 1 : 0, v: 0 }, press: { x: 0, v: 0 } } }
  const { drawMark } = {
${mark}
  }
  const frame = () => {
    const on = input.checked
    const box = boxSizes[sizeName] ?? boxSizes.lg
    const unit = box / BOX
    const size = { width: (BOX + MARGIN.x * 2) * unit, height: (BOX + MARGIN.top + MARGIN.bottom) * unit }
    return {
${spec}
    }
  }
  const motion = attachCanvas(canvas, frame)
  const press = () => {
    if (input.disabled) return
    down = true
    motion.wake()
  }
  const unpress = () => {
    down = false
    motion.wake()
  }
  const endings = ['pointerup', 'pointercancel', 'pointerleave']
  input.addEventListener('pointerdown', press)
  endings.forEach((name) => input.addEventListener(name, unpress))
  return {
    update(next) {
      sizeName = next
      const { unit, width, height } = frame()
      canvas.parentElement.style.setProperty('--lg-check-size', BOX * unit + 'px')
      placeCanvas(canvas, width, height, -MARGIN.x * unit, -MARGIN.top * unit)
      motion.wake()
    },
    dispose() {
      input.removeEventListener('pointerdown', press)
      endings.forEach((name) => input.removeEventListener(name, unpress))
      motion.dispose()
    },
  }
}
`
}

export async function vendorControls(read, write, excerpt) {
  const modules = ['runtime', 'tokens', 'draw', 'physics']
  const shared = modules.map(async (name) => {
    const source = await read('controls/glass/' + name + '.ts')
    const adapted = source
      .replace("'../../engine'", "'./engine'")
      .replace(/from '\.\/(tokens|physics)'/g, "from './control-$1'")

    await write('control-' + name, adapted)
  })

  await Promise.all([
    ...shared,
    write('control-canvas', canvasHost),
    ...[
      ['Switch', switchModule],
      ['RangeSlider', rangeModule],
      ['Checkbox', checkboxModule],
    ].map(async ([name, build]) => {
      const source = await read('controls/' + name + '.tsx')

      await write(
        'control-' + name.toLowerCase(),
        build((start, end) => excerpt(source, start, end)),
      )
    }),
  ])
}
