export type SpriteCrop = readonly [
  left: number,
  top: number,
  width: number,
  height: number,
]

export declare const townBuildingCrops: Readonly<
  Record<string, Readonly<Record<string, SpriteCrop>>>
>
