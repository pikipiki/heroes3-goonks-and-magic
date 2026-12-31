import type { EngineState } from './engine/engine-state.mjs'
import type { LayoutRegion } from './mobile-layout.mjs'
import type { PixelSize } from './relief/contracts/graphics.types.mjs'
import type { MapReading } from './relief/contracts/map.types.mjs'

export interface MapReadings {
  readonly learn: (state: EngineState) => void
  readonly region: () => LayoutRegion | undefined
  readonly size: () => PixelSize
  readonly showIn: (scene: HTMLCanvasElement) => void
  readonly scaleTo: (scale: number) => void
  readonly attach: (host: HTMLElement) => void
  readonly read: () => MapReading | undefined
}
