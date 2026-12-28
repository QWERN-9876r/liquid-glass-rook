export type Material = 'clear' | 'tinted'
export type Droplet = 'none' | 'apart' | 'merged'

export interface GlassOptics {
  tintColor?: string
  tint?: number
  borderColor?: string
  borderAlpha?: number
  borderWidth?: number
  outlineColor?: string
  outlineAlpha?: number
  outlineWidth?: number
  frostMix?: number
  frostEdge?: number
  saturation?: number
  refraction?: number
  bendMode?: 'bezel' | 'radial'
  bendDepth?: number
  bendCurve?: number
  dispersion?: number
  magnify?: number
  light?: number
  cursorLight?: boolean
  shadow?: number
  dark?: GlassOptics
}

export interface LayerOptions {
  material: Material
  droplet: Droplet
  tint: number
  blur: number
  live: boolean
  swell: boolean
  pull: boolean
  pulse: number
  pulseHold?: number | null
  optics: GlassOptics | null
  disabled: boolean
  backdrop?: string | null
  except?: string | null
  trigger?: string | null
  slack?: number
}

export interface LayerHandle {
  dispose(): void
  update(options: LayerOptions): void
}

export function mountLayer(canvas: HTMLCanvasElement, options: LayerOptions): LayerHandle
export const GLASS_CSS: string
export function followGlass(root: Element): void
