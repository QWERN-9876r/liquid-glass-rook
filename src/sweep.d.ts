export type SweepFrom = 'top' | 'bottom' | 'left' | 'right' | 'center'

export interface SweepAnchor {
  at: { x: number; y: number }
  keep?: Element
  under?: Element | null
  span?: number
  above?: number
  from?: SweepFrom
}

export interface SweepOptions extends SweepAnchor {
  colors?: readonly string[] | null
  work?: Promise<unknown>
  change: () => unknown
}

export function sweepPage(options: SweepOptions): boolean
export function sweepFrom(control: Element, from?: SweepFrom): SweepAnchor
export function warmSweep(control?: Element, from?: SweepFrom): () => void
export function pullPage(control: Element, from?: SweepFrom): () => void
