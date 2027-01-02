import type { syncAssets } from '../src/browser/asset-cache.mts'

type SyncOptions = Parameters<typeof syncAssets>[0]
type AssetDisk = SyncOptions['opfs']
type FixtureDisk = {
  -readonly [Method in keyof AssetDisk]: AssetDisk[Method]
}

interface CacheContent {
  size: number
  hash: string
  url?: string
}

export interface CacheChunk extends CacheContent {
  offset: number
}

export interface CacheFile extends CacheContent {
  path: string
  chunks: CacheChunk[]
}

export interface CacheFixture {
  file: CacheFile
  manifest: { files: CacheFile[] }
  storage: {
    getItem: () => string
    setItem: (name: string, value: string) => string
  }
  opfs: FixtureDisk
  fetcher: NonNullable<SyncOptions['fetcher']>
  digest: (bytes: Uint8Array) => Promise<string>
  writes: [string, number, number][]
  entries: Record<string, { length: number }>
  network: () => number
}
