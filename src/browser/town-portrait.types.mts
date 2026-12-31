import type { TownBuilding, TownState } from './town-portrait-layout.mjs'

export interface TownIdentity extends Pick<TownState, 'townFaction'> {
  readonly buildings?: readonly Pick<TownBuilding, 'key'>[] | undefined
}

export type TownPortraitPaintContext = Pick<
  CanvasRenderingContext2D,
  'drawImage' | 'save' | 'restore'
> &
  Partial<Pick<CanvasRenderingContext2D, 'shadowColor' | 'shadowBlur'>>

export type ShownSize = Pick<DOMRect, 'width' | 'height'>
