export interface SpriteDimensions {
  readonly width: number
  readonly height: number
}

export declare const townBuildingArt: Readonly<
  Record<string, Readonly<Record<string, SpriteDimensions>>>
>
