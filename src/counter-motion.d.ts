export interface CounterMotion {
  dispose(): void
  update(text: string, value: number, follow: boolean): void
}

export function mountCounter(element: HTMLElement): CounterMotion
