import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { argv } from 'node:process'
import { dirname, resolve } from 'node:path'
import { fileURLToPath, URL } from 'node:url'
import ts from 'typescript'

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

function section(start, end, from = 0) {
  const begin = layer.indexOf(start, from)
  const finish = layer.indexOf(end, begin + start.length)

  if (begin < 0 || finish < 0) throw new Error(`upstream glass layer changed near ${start}`)

  return layer.slice(begin, finish)
}

// Reuse the upstream layer's effect body. Rook supplies the canvas, current options and lifetime.
const imports = section('import { drawAround', 'export type GlassMaterial')
const constants = section('const PRESS_SCALE', '/**\n * Whether two things')
const body = section('    const host = canvas?.parentElement', '\n  }, [material, backdrop')
const adapted = `
${imports}
${constants}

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

await mkdir(out, { recursive: true })

const renderer = Object.keys(hashes).filter((name) => name.endsWith('.ts'))

await Promise.all([
  ...renderer.map(async (name) => writeModule(name.slice(0, -3), await upstream(name))),
  writeModule('glass-layer', adapted),
])
