export interface CreaturePortraitCanvas {
  readonly kind: 'canvas'
  readonly creatureId: string
  readonly creatureKey: string
  readonly label: string
}

export interface CreaturePortraitImage {
  readonly kind: 'image'
  readonly source: string
  readonly alt: string
  readonly fallback: CreaturePortraitCanvas
}

export type CreaturePortraitArtwork =
  CreaturePortraitCanvas | CreaturePortraitImage

export interface CreaturePortraitProps {
  readonly portrait: CreaturePortraitArtwork
  readonly paintCanvas: (canvas: HTMLCanvasElement) => void
}

export interface CreaturePortraitCanvasProps {
  readonly portrait: CreaturePortraitCanvas
  readonly paintCanvas: (canvas: HTMLCanvasElement) => void
}
