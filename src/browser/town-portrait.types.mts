export type TownPortraitPaintContext = Pick<
  CanvasRenderingContext2D,
  'drawImage' | 'save' | 'restore'
> &
  Partial<Pick<CanvasRenderingContext2D, 'shadowColor' | 'shadowBlur'>>

export type ShownSize = Pick<DOMRect, 'width' | 'height'>
