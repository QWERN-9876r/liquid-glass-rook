export interface SearchMotion {
  update(open: boolean): void
  dispose(): void
}

export function mountSearch(host: HTMLElement, clip: HTMLElement, body: HTMLElement): SearchMotion
