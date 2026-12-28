export interface CarouselMotion {
  update(index: number, total: number, bend: boolean): void
  dispose(): void
}

export function mountCarousel(
  viewport: HTMLElement,
  row: HTMLElement,
  index: number,
  choose: (index: number) => void,
  bend: boolean,
): CarouselMotion
