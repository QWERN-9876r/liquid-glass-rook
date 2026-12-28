export function mountPopup(
  anchor: HTMLCanvasElement,
  canvas: HTMLCanvasElement,
  hold: HTMLElement,
  shadow: HTMLElement,
  opening: 'morph' | 'grow' | 'stretch',
  from: 'top' | 'bottom',
  matchWidth?: boolean,
): () => void
