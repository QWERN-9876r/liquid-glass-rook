import type { GlassOptics } from './renderer.js'

export function mountToast(host: HTMLElement): () => void

export function mountToastStack(region: HTMLElement, list: HTMLElement): () => void

export const toastOptics: GlassOptics
export const toastTint: number
export const toastBlur: number
