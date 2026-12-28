export interface DateWheelSpec {
  type: 'year' | 'month' | 'day' | 'hour' | 'minute'
  label: (value: number) => string
  min: number
  count: number
  step: number
  cyclic: boolean
}

export interface DateWheelMotion {
  update(spec: DateWheelSpec, value: number, disabled: boolean): void
  dispose(): void
}

export function mountDateWheel(
  node: HTMLElement,
  drum: HTMLElement,
  lens: HTMLElement,
  spec: DateWheelSpec,
  value: number,
  disabled: boolean,
  commit: (value: number) => boolean,
): DateWheelMotion
