export interface LensMotion {
  dispose(): void
  select(): void
}

export function mountLens(
  canvas: HTMLCanvasElement,
  orientation: 'horizontal' | 'vertical',
  disabled: boolean,
): LensMotion
