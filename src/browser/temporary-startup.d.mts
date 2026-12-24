export type AssetRead = readonly [path: string, offset: number]

declare const startupReads: readonly AssetRead[]
export default startupReads

export declare const gameplayReads: readonly AssetRead[]
