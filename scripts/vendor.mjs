import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { argv } from 'node:process'
import { dirname, resolve } from 'node:path'
import { fileURLToPath, URL } from 'node:url'
import ts from 'typescript'
import { vendorControls } from './vendor-controls.mjs'
import { vendorLayout } from './vendor-layout.mjs'

const revision = 'eb79ea775ff7f099145a2731c4468dc756337fbf'
const origin = 'https://raw.githubusercontent.com/bilalgursen/liquid-glass'
const directory = 'src/components/liquid-glass'
const out = new URL('../dist/upstream/', import.meta.url)
const cache = new URL('../dist/vendor-cache/', import.meta.url)
const local = argv[2]
const hashes = {
  'engine.ts': '59740922602553684212aded79fae149e0284843b67629c0f46af0b89c3686d1',
  'dom-snapshot.ts': '75ed63f359151153fd4e94258f3fb415180452d32b0ddb22adc629475f48b04a',
  'glass-gather.ts': '88124e11e2e1921835b6776e067a4558ddca9c19fc463c455edbe27d42baf5c1',
  'glass-sweep.ts': '5d84860ff26ca212b1881b25d64f478de28dc1c99ea11a44c1f47efc327a2a7d',
  'glass-wave-model.ts': 'fc3783318dd216818719805ee6663a3c7fb0ded32fbbc8614b108ce2ea6d1404',
  'glass-wave-renderer.ts': 'a9521f8658633bab086b5ea9c594db53d473e763ff88a92a27440afcb7c06974',
  'glass-layer.tsx': '700aff9aeb168bcaa4a7e533ee5843f725902adab9f635f44620eb3ec23167c7',
  'glass-slide-to-confirm.tsx': 'fb1083a108af0f5d60e4e6bf9601ffc7793fe75de129bb54b563d958259da4a6',
  'glass-lens.tsx': '3eea7db919cba35a28b29cf6c2847f2568988e9935b814220dcc0ee84f44d0d9',
  'glass-counter.tsx': '949b4bf5ef509876afdd1f1307c5d5a98baaef9f9036bea65097554cce9bb13e',
  'glass-popup.tsx': '8fd1d10ee9276c042a3642d1336326b5a15f9959f0acf93dc43418fcd9c67d96',
  'glass-accordion.tsx': '02fe8684de1df4c76468433c6d549294a7346fd9f185860d5911e8686dacc7fc',
  'glass-search.tsx': '70c6157d339a2e9dfc4e701068ede931401515780aed16e65a1d623df0398c6e',
  'glass-date-reel.tsx': '54c87165929014a2225207c4d82b6cc962cda12158039eb203bb674e83a7a7ed',
  'glass-carousel.tsx': '0074b3cf0f9eafdbb9486e5e5d9ccd0bbbc1430b10658797de024f3b7f91e8ca',
  'glass-toast.tsx': '6e5bf343be7a9d6f1c199596bba4b336f6b32bcfba27f12fd8f59ccc370d79b3',
  'controls/glass/runtime.ts': '0517c1c8b9eb28d8d0a87bd345e4500f957ed098923a269559b01ca18ed803f1',
  'controls/glass/draw.ts': '3252e6996a439af0179579173fafc39cddfd588be8d803f188ad64fa4859ee69',
  'controls/glass/physics.ts': 'bff75e98981989b20adf305e28983ed0adccee2223ef97573b109749f16c62f4',
  'controls/glass/tokens.ts': 'c627c1be17e2ef26489eba8df7559d3acecf9e7da202f7e66b8df76c373a2d84',
  'controls/Switch.tsx': '68242fa544831deb1a6b0469a8b35d9588f4d8c0077181864bf5946b9d77a7eb',
  'controls/Checkbox.tsx': '3e81f40eddb35b868473ef1c316ae33ec906f7c5dc17280822b3e2ae1e600a97',
  'controls/RangeSlider.tsx': '7be9652323d60a6c02a5f7238835bac4613060c5770ee085c2c36dffb89a4a50',
}

function verify(name, source) {
  if (createHash('sha256').update(source).digest('hex') !== hashes[name]) {
    throw new Error(`unexpected upstream contents for ${name} (expected ${revision})`)
  }

  return source
}

async function upstream(name) {
  const cached = new URL(name + '.txt', cache)

  if (!local) {
    try {
      return verify(name, await readFile(cached, 'utf8'))
    } catch (error) {
      if (error.code !== 'ENOENT') throw error
    }
  }

  let source

  if (local) {
    source = await readFile(resolve(local, directory, name), 'utf8')
  } else {
    const response = await globalThis.fetch(`${origin}/${revision}/${directory}/${name}`)

    if (!response.ok) throw new Error(`could not download ${name} (HTTP ${response.status})`)
    source = await response.text()
  }

  verify(name, source)
  await mkdir(dirname(fileURLToPath(cached)), { recursive: true })
  await writeFile(cached, source)

  return source
}

function writeModule(name, source) {
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2024 },
  })
  const js = outputText.replace(/(from ['"])(\.\/[^'"]+)(['"])/g, '$1$2.js$3')

  return writeFile(new URL(name + '.js', out), js)
}

const layer = await upstream('glass-layer.tsx')

function excerpt(source, start, end) {
  const begin = source.indexOf(start)
  const finish = source.indexOf(end, begin + start.length)

  if (begin < 0 || finish < 0) throw new Error(`upstream glass layer changed near ${start}`)

  return source.slice(begin, finish)
}

// Reuse the upstream layer's effect body. Rook supplies the canvas, current options and lifetime.
const section = (start, end) => excerpt(layer, start, end)
const imports = section('import { drawAround', 'export type GlassMaterial')
const constants = section('const PRESS_SCALE', '/**\n * Whether two things')
const follow = section('const followed =', '/** Injects GLASS_CSS')
const attachStart = '    const host = canvas?.parentElement'
const springStart = '    const drop: Spring = { x: 0, v: 0 }'
const body = [
  section(attachStart, springStart),
  // Start at the requested resting shape. March the spring only after a prop or gesture changes it.
  '    const drop: Spring = { x: droplet === "apart" ? 1 : 0, v: 0 }',
  section(springStart, '\n  }, [material, backdrop').slice(springStart.length),
].join('')
const adapted = `
${imports}
${constants}
${follow}

function attachLayer(canvas, options) {
  const {
    material = 'clear', droplet = 'none', tint = 0.6, blur = 0, backdrop,
    live = false, slack = 0, except, trigger, disabled = false, swell = true,
    pulse, pulseHold, pull = true, restHeight, optics,
  } = options
  const roomX = Math.max(0, typeof slack === 'number' ? slack : (slack.x ?? 0))
  const roomY = Math.max(0, typeof slack === 'number' ? slack : (slack.y ?? 0))
  const fixedWidth = typeof slack === 'object' && !!slack.fixedWidth
  const dropletRef = { current: droplet }
  const tuneRef = { current: { tint, blur, optics, restHeight } }
  const pokeRef = { current: null }
  const pulseRef = { current: null }
  const pulseHoldRef = { current: pulseHold }
  const nodRef = { current: null }
  let lastPulse = pulse

  function attach() {
${body}
  }

  const dispose = attach()
  if (!dispose) return null

  return {
    dispose,
    update(next) {
      const mode = next.droplet ?? 'none'
      const previous = dropletRef.current
      dropletRef.current = mode
      tuneRef.current = { ...tuneRef.current, ...next }
      pulseHoldRef.current = next.pulseHold ?? pulseHold
      if (previous !== mode && previous !== 'none' && mode !== 'none') nodRef.current?.()
      if (!Object.is(lastPulse, next.pulse)) pulseRef.current?.()
      lastPulse = next.pulse
      pokeRef.current?.()
    },
  }
}
const structural = ['material', 'live', 'swell', 'pull', 'disabled', 'backdrop', 'except', 'trigger', 'slack']

export function mountLayer(canvas, initial) {
  let options = initial
  let layer = attachLayer(canvas, options)
  let stopped = false

  const observer = new MutationObserver(() => {
    if (!canvas.isConnected) dispose()
  })
  observer.observe(canvas.ownerDocument, { childList: true, subtree: true })

  function dispose() {
    if (stopped) return
    stopped = true
    layer?.dispose()
    layer = null
    observer.disconnect()
  }

  return {
    dispose,
    update(next) {
      if (stopped) return
      if (structural.some((option) => !Object.is(next[option], options[option]))) {
        layer?.dispose()
        layer = attachLayer(canvas, next)
      } else {
        layer?.update(next)
      }
      options = next
    },
  }
}

`

// Keep the upstream gesture and per-frame paint code intact. The Rook components own the DOM,
// public props, asynchronous state and lifetime that React owns in the reference implementation.
function slideModule(source) {
  const declarations = excerpt(
    source,
    'import { drawAround',
    'export type GlassSlideState',
  ).replace("import { GlassStyles } from './glass-layer'\n", '')
  const setup = excerpt(source, '    const ctx = canvas?.getContext', '\n  }, [])')
    .replace(
      "    root.addEventListener('pointercancel', onUp)",
      "    root.addEventListener('pointercancel', onUp)\n    root.addEventListener('lostpointercapture', onUp)",
    )
    .replace(
      "      root.removeEventListener('pointercancel', onUp)",
      "      root.removeEventListener('pointercancel', onUp)\n      root.removeEventListener('lostpointercapture', onUp)",
    )

  return `
${declarations}
${excerpt(source, 'const OPTION_UNITS', 'const MARK_GLOW')}
${excerpt(source, 'const FILL_BULGE', 'const bandOf')}
${excerpt(source, 'const SPIN_AT', '// Track height')}
${excerpt(source, 'const CHEVRON', 'const Spinner')}

export function mountSlide(root, canvas, initial) {
  const live = { current: initial }
  const controller = { current: null }

  function attach() {
${setup}
  }

  const cleanup = attach()
  return {
    dispose() { cleanup?.() },
    update(next) {
      const previous = live.current
      live.current = next
      if (previous.state !== 'idle' && next.state === 'idle') controller.current?.unlock()
      controller.current?.wake()
    },
  }
}
`
}

function lensModule(source) {
  const declarations = excerpt(source, 'import { drawAround', 'export type GlassLensProps').replace(
    "import { GlassStyles } from './glass-layer'\n",
    '',
  )
  const setup = excerpt(
    source,
    '    const root = canvas?.parentElement',
    '\n  }, [disabled, orientation])',
  )

  return `
${declarations}
export function mountLens(canvas, orientation, disabled) {
  const syncRef = { current: null }
  function attach() {
${setup}
  }
  const cleanup = attach()
  syncRef.current?.(false)
  return {
    dispose() { cleanup?.() },
    select() { syncRef.current?.(true) },
  }
}
`
}

function counterModule(source) {
  const declarations = excerpt(source, 'export const REEL', 'export type GlassCounterProps')
  const update = excerpt(source, '    // The same number', '\n  }, [text, value, follow])')

  return `
${declarations}

export function mountCounter(el) {
  const s = { text: '', value: 0, cols: null, raf: 0 }
  const doc = el.ownerDocument
  if (!doc.getElementById('liquid-glass-rook-reel')) {
    const style = doc.createElement('style')
    style.id = 'liquid-glass-rook-reel'
    style.textContent = CSS
    doc.head.append(style)
  }
  return {
    dispose() { cancelAnimationFrame(s.raf) },
    update(text, value, follow) {
${update}
    },
  }
}
`
}

function popupModule(source) {
  const declarations = excerpt(source, 'import { drawAround', 'export type GlassPopup =')
    .replace(
      'import { GlassStyles, whenSettled, type GlassOptics }',
      'import { whenSettled, type GlassOptics }',
    )
    // The menu and its trigger share one lens while joined. A rectangular cut between
    // two canvases can expose the edge of the moving glass, especially on fractional pixels.
    .replace(
      'const onPanel = !!morph',
      'const onPanel = (!!morph || (content?.querySelector("[data-glass-caption]") && !grows && (!card || joined)))',
    )
    .replace('s.parted || s.morph ?', 's.parted || s.onPanel || s.morph ?')
    .replace(
      'const list = listOf()\n    set(host,',
      `const list = listOf()
    const caption = content?.querySelector<HTMLElement>('[data-glass-caption]')
    if (caption && host) {
      const visible = s.onPanel
      caption.style.display = visible ? 'block' : 'none'
      if (visible) {
        const style = getComputedStyle(host)
        caption.style.font = style.font
        caption.style.color = style.color
        caption.style.left = (s.a.left + s.a.width / 2) + 'px'
        caption.style.top = (s.a.top + s.a.height / 2 + s.sway.y) + 'px'
        caption.style.scale = (s.sc * s.stretch.x * s.sway.sx) + ' ' + (s.sc * s.stretch.y * s.sway.sy)
      }
    }
    set(host,`,
    )
    .replace(
      'const release = () => holdEl?.getAnimations().forEach((a) => a.finish())',
      'const release = () => {\n    holdEl?.getAnimations().forEach((a) => a.finish())\n    if (content?.hasAttribute("data-ending-style")) finishClose(content)\n  }',
    )

  return `
${declarations}

function finishClose(panel) {
  for (const transition of panel.getAnimations()) {
    if (['display', 'overlay'].includes(transition.transitionProperty)) transition.finish()
  }
}

export function mountPopup(anchor, canvas, hold, shadow, opening, from, matchWidth = false) {
  const panel = canvas.parentElement
  const control = anchor.parentElement
  const doc = canvas.ownerDocument
  if (!doc.getElementById('liquid-glass-rook-popup')) {
    const style = doc.createElement('style')
    style.id = 'liquid-glass-rook-popup'
    style.textContent = CSS
    doc.head.append(style)
  }
  const popup = createMorph(matchWidth, opening, from)
  const stopTrigger = popup.setTrigger(anchor)
  const stopPanel = popup.setPanel(canvas, hold, shadow)
  const sync = (event) => {
    const open = event.newState === 'open'
    control.setAttribute('aria-expanded', String(open))
    panel.toggleAttribute('data-open', open)
    panel.toggleAttribute('data-ending-style', !open)
    panel.inert = !open
  }
  panel.addEventListener('beforetoggle', sync)
  return () => {
    panel.removeEventListener('beforetoggle', sync)
    stopPanel()
    stopTrigger()
  }
}
`
}

await mkdir(out, { recursive: true })

const renderer = Object.keys(hashes).filter((name) => name.endsWith('.ts') && !name.includes('/'))

await Promise.all([
  ...renderer.map(async (name) => writeModule(name.slice(0, -3), await upstream(name))),
  writeModule('glass-layer', adapted),
  upstream('glass-slide-to-confirm.tsx').then((source) =>
    writeModule('glass-slide-motion', slideModule(source)),
  ),
  upstream('glass-lens.tsx').then((source) => writeModule('glass-lens-motion', lensModule(source))),
  upstream('glass-counter.tsx').then((source) =>
    writeModule('glass-counter-motion', counterModule(source)),
  ),
  upstream('glass-popup.tsx').then((source) =>
    writeModule('glass-popup-motion', popupModule(source)),
  ),
  vendorControls(upstream, writeModule, excerpt),
  vendorLayout(upstream, writeModule, excerpt),
])
