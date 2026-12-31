import type { PNG } from 'pngjs'

export type PixelGrid = Readonly<Pick<PNG, 'width' | 'height'>>
export type PixelImage = Readonly<Pick<PNG, keyof PixelGrid | 'data'>>
export type PixelPosition = readonly [number, number]
