import type { Mock } from 'vitest'

export interface DrawingContext {
  clearRect: Mock<(...values: number[]) => void>
  drawImage: Mock<(...values: unknown[]) => void>
}

export interface PortraitCanvas extends HTMLElement {
  getContext: () => DrawingContext | null
}

export interface PortraitWindow {
  addEventListener(name: string, listener: () => void): void
  goonkPortraitAtlas?: { name: string }
  goonkPortraitIds?: Map<number, number>
  goonkPortraitVersion?: number
}
