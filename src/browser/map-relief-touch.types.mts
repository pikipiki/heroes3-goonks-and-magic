import type {
  FittedLayout,
  LayoutPoint,
  LayoutRegion,
} from './mobile-layout.mjs'
import type { PixelSize } from './relief/contracts/graphics.types.mjs'
import type { ReliefMap } from './relief/contracts/map.types.mjs'

export interface MapTouchView {
  readonly layout: FittedLayout
  readonly region: LayoutRegion
  readonly centre: LayoutPoint
}

export interface MapTouchScene extends MapTouchView {
  readonly size: PixelSize
  readonly map: Pick<ReliefMap, 'pick' | 'ground'>
}

export interface MapTapReceiver {
  readonly onTap: (point: LayoutPoint, held: boolean) => void
  readonly onDrag: (across: number, down: number) => void
}

export interface MapTap {
  readonly place: LayoutPoint
  readonly held: boolean
  readonly until: number
  readonly receiver: MapTapReceiver
}

export interface MapTouches {
  readonly tapAt: (
    point: LayoutPoint,
    held: boolean,
    receiver: MapTapReceiver,
  ) => void
  readonly drag: (from: LayoutPoint, towards: LayoutPoint) => LayoutPoint
  readonly finish: () => void
}
