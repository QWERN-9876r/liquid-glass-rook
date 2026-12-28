export type { ControlMotion } from './control-motion.js'
import type { ControlMotion } from './control-motion.js'

export function mountSwitch(
  input: HTMLInputElement,
  canvas: HTMLCanvasElement,
  change: (checked: boolean) => void,
): ControlMotion
