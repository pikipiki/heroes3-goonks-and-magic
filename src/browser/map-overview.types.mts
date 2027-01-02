export type MapSurface = Pick<HTMLCanvasElement, 'width' | 'height'>

export interface MapPainter<Source extends MapSurface> {
  readonly canvas: MapSurface
  strokeStyle?: CanvasRenderingContext2D['strokeStyle']
  lineWidth?: number
  fillStyle?: CanvasRenderingContext2D['fillStyle']
  imageSmoothingEnabled?: boolean
  save(): void
  restore(): void
  fillRect: CanvasRenderingContext2D['fillRect']
  strokeRect: CanvasRenderingContext2D['strokeRect']
  drawImage: (
    image: Source | HTMLCanvasElement,
    left: number,
    top: number,
    width: number,
    height: number,
    targetLeft: number,
    targetTop: number,
    targetWidth: number,
    targetHeight: number,
  ) => void
}
