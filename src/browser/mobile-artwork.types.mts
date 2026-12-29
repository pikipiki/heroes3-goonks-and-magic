export interface MobilePortraitSubject {
  readonly id?: number | undefined
  readonly key?: string | undefined
  readonly name?: string | null | undefined
  readonly icon?: string | number | null | undefined
}

export interface MobileArtwork {
  readonly asset: (icon: MobilePortraitSubject['icon']) => string
  readonly portraitSource: (
    unit?: MobilePortraitSubject | null,
  ) => string | undefined
  readonly portrait: (
    unit: MobilePortraitSubject,
  ) => HTMLImageElement | HTMLCanvasElement
}
