export interface PixelGrid {
  readonly width: number
  readonly height: number
  readonly data: Buffer
}

export const toleratedPixelBudget: number
export const toleratedClusterSize: number

export function isAntialiasingPixel(
  reference: PixelGrid,
  current: PixelGrid,
  index: number,
): boolean

export function largestCluster(
  width: number,
  height: number,
  pixels: readonly number[],
): number

export function isWithinTolerance(
  width: number,
  height: number,
  pixels: readonly number[],
): boolean
