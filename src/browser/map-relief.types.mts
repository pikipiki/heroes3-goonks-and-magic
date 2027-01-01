import type { EngineState } from './engine/engine-state.mjs'
import type { MapTouches } from './map-relief-touch.types.mjs'
import type { FittedLayout } from './mobile-layout.mjs'
import type {
  ReliefMap,
  ReliefMapOptions,
} from './relief/contracts/map.types.mjs'

export interface MapReliefModule {
  readonly openReliefMap: (options: ReliefMapOptions) => ReliefMap | undefined
}

export type MapReliefRequest = Pick<
  ReliefMapOptions,
  'quality' | 'start' | 'read'
>

export interface MapOpeningWait {
  readonly forget: () => void
  readonly isStillOpening: () => boolean
}

export interface MapRelief extends Pick<MapTouches, 'tapAt' | 'drag'> {
  readonly learn: (state: EngineState) => void
  readonly openEarly: () => boolean
  readonly follow: (
    scene: HTMLCanvasElement,
    layout: FittedLayout,
  ) => 'relief' | 'flat'
  readonly zoomFor: (scale: number, least: number) => number
}
