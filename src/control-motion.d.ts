type GlassSize = 'sm' | 'md' | 'lg' | 'xl'

export interface ControlMotion {
  update(size: GlassSize): void
  dispose(): void
}
