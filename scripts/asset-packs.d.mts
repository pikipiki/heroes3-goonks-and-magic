import type {
  AssetChunk,
  AssetFile,
  PackOptions,
} from '../src/scripts/asset-packs.mts'

export interface PackInput extends Omit<AssetFile, 'chunks'> {
  chunks: Partial<AssetChunk>[]
}

export function deduplicateAssetURLs(files: PackInput[]): {
  filesShared: number
  bytesShared: number
}

export function packSmallAssets(
  files: PackInput[],
  readFile: (file: PackInput) => Uint8Array,
  writePack: (url: string, bytes: Buffer<ArrayBuffer>) => void,
  options?: Pick<PackOptions, 'limit' | 'maxSize'> & {
    include?: (file: PackInput) => boolean
  },
): number
