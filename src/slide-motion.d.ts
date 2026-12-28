export interface SlideOptions {
  run(): void
  state: 'idle' | 'pending' | 'success'
  threshold: number
  hint: boolean
  disabled: boolean
  fill: boolean
  mirror: boolean
  shimmers: boolean
}

export interface SlideMotion {
  dispose(): void
  update(options: SlideOptions): void
}

export function mountSlide(
  root: HTMLElement,
  canvas: HTMLCanvasElement,
  options: SlideOptions,
): SlideMotion
