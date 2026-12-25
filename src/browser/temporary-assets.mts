import { ROOT } from './asset-cache.mjs'
import { installAssetFile, type EngineFileSystem } from './lazy-assets.mjs'
import {
  fetchBinary,
  readBinary,
  type FetchRange,
  type ReadRange,
} from './temporary-asset-transport.mjs'
import type { AssetRead } from './temporary-startup.mjs'

interface TemporaryChunk {
  readonly offset: number
  readonly size: number
  readonly url?: string
  readonly packSize?: number
  readonly packOffset?: number
}

interface TemporaryAsset {
  readonly path?: string
  readonly url?: string
  readonly size: number
  readonly chunks: readonly TemporaryChunk[]
}

interface AssetBlock {
  readonly url: string
  readonly key: string
  readonly size: number
  readonly start: number
  readonly end: number
}

interface BlockPosition {
  readonly url: string
  readonly size: number
  readonly start: number
  readonly count: number
  readonly step: number
}

type ReportBytes = (bytes: number) => void

interface ReaderOptions {
  readonly read?: ReadRange
  readonly fetchBlock?: FetchRange
  readonly maxBytes?: number
  readonly blockBytes?: number
  readonly onFetch?: ReportBytes | undefined
}

interface PrefetchOptions {
  readonly concurrency?: number
  readonly reserveBytes?: number
  readonly trackProgress?: boolean
  readonly onPlan?: ReportBytes
}

interface TemporaryModule {
  readonly FS: EngineFileSystem & {
    readonly mkdirTree: (path: string) => unknown
  }
}

const mebibyte = 1024 * 1024

function createByteStore(maxBytes: number) {
  const cache = new Map<string, Uint8Array>()
  let cachedBytes = 0

  function remove(key: string, bytes: Uint8Array) {
    cache.delete(key)
    cachedBytes -= bytes.length
  }

  const replacedBy = (key: string) =>
    [...cache].filter(
      ([stored]) =>
        stored === key || (!key.includes('#') && stored.startsWith(`${key}#`)),
    )

  return {
    has: (key: string) => cache.has(key),
    bytes: () => cachedBytes,
    touch(key: string) {
      const bytes = cache.get(key)
      if (bytes) {
        cache.delete(key)
        cache.set(key, bytes)
      }

      return bytes
    },
    remember(
      key: string,
      bytes: Uint8Array,
      reserveBytes: number | null = null,
    ) {
      if (bytes.length > maxBytes) return false

      const replaced = replacedBy(key)
      const freed = replaced.reduce((sum, [, part]) => sum + part.length, 0)
      if (
        reserveBytes !== null &&
        cachedBytes - freed + bytes.length >
          Math.max(0, maxBytes - reserveBytes)
      )
        return false

      for (const [stored, part] of replaced) remove(stored, part)

      for (const [oldest, part] of cache) {
        if (cachedBytes + bytes.length <= maxBytes) break

        remove(oldest, part)
      }

      cache.set(key, bytes)
      cachedBytes += bytes.length

      return true
    },
  }
}

type ByteStore = ReturnType<typeof createByteStore>

function locate(
  file: TemporaryAsset,
  position: number,
  blockBytes: number,
): BlockPosition {
  const chunk = file.chunks.find(
    ({ offset, size }) => offset <= position && position < offset + size,
  )
  if (!chunk) throw Error('Archive du jeu incomplète.')

  const isArchive = /^Data\/[^/]+\.(lod|snd)$/i.test(file.path ?? '')
  const url = chunk.url || file.url
  const size = chunk.packSize || (chunk.url ? chunk.size : file.size)
  const base = chunk.packOffset ?? (chunk.url ? 0 : chunk.offset)
  const start = base + position - chunk.offset
  const count = chunk.offset + chunk.size - position
  if (!url || start < 0 || start + count > size)
    throw Error('Archive du jeu incomplète.')

  const step = isArchive && size >= 2 * blockBytes ? blockBytes : size

  return { url, size, start, count, step }
}

function blockAt({ url, size, step }: BlockPosition, position: number) {
  const start = Math.floor(position / step) * step
  const end = Math.min(start + step, size)

  return { url, key: `${url}#${start}`, size, start, end }
}

const isStored = (store: ByteStore, { url, key }: AssetBlock) =>
  store.has(url) || store.has(key)

function planBlocks(
  positions: Iterable<BlockPosition>,
  store: ByteStore,
  budget: number,
) {
  const plan = new Map<string, AssetBlock>()
  let planned = 0
  for (const position of positions) {
    const block = blockAt(position, position.start)
    const length = block.end - block.start
    if (plan.has(block.key) || plan.has(block.url) || isStored(store, block))
      continue

    if (planned + length > budget) continue

    plan.set(length === block.size ? block.url : block.key, block)
    planned += length
  }

  return { planned, blocks: [...plan.values()] }
}

function createPrefetch(
  store: ByteStore,
  {
    fetchBlock,
    maxBytes,
    blockBytes,
    onFetch,
  }: Required<Omit<ReaderOptions, 'read' | 'onFetch'>> & {
    readonly onFetch: ReportBytes
  },
) {
  const downloads = new Map<string, Promise<void>>()

  function queueDownload(url: string, action: () => Promise<void>) {
    const previous = downloads.get(url) || Promise.resolve()
    const task = previous.catch(() => {}).then(action)
    downloads.set(url, task)

    return task
  }

  return async (
    entries: Iterable<AssetRead>,
    files: readonly TemporaryAsset[],
    {
      concurrency = 6,
      reserveBytes = 8 * mebibyte,
      trackProgress = true,
      onPlan = () => {},
    }: PrefetchOptions = {},
  ): Promise<void> => {
    const byPath = new Map(files.map((file) => [file.path, file]))
    const positions = [...entries].flatMap(([path, position]) => {
      const file = byPath.get(path)

      return file && position < file.size
        ? [locate(file, position, blockBytes)]
        : []
    })
    const budget = Math.max(0, maxBytes - store.bytes() - reserveBytes)
    const { planned, blocks } = planBlocks(positions, store, budget)
    onPlan(planned)
    const queue = blocks.values()
    const skipped = new Set<string>()

    const isSettled = (block: AssetBlock) =>
      skipped.has(block.url) || isStored(store, block)

    const reserved = trackProgress ? null : reserveBytes

    async function download(block: AssetBlock) {
      if (isSettled(block)) return

      const { url, key, size, start, end } = block
      const bytes = await fetchBlock(url, size, start, end)
      if (trackProgress) onFetch(bytes.length)

      if (bytes.length !== size && bytes.length !== end - start) return

      const name = bytes.length === size ? url : key
      if (!store.remember(name, bytes, reserved)) skipped.add(url)
    }

    async function work() {
      for (const block of queue) {
        if (isSettled(block)) continue

        const needed = store.bytes() + block.end - block.start
        if (!trackProgress && needed > maxBytes - reserveBytes) break

        const task = queueDownload(block.url, () => download(block))
        try {
          await task
        } catch (error) {
          if (trackProgress) throw error
        } finally {
          if (downloads.get(block.url) === task) downloads.delete(block.url)
        }
      }
    }

    const workers = Math.min(concurrency, blocks.length)
    await Promise.all(Array.from({ length: workers }, work))
  }
}

export function createTemporaryAssetReader({
  read = readBinary,
  fetchBlock = fetchBinary,
  maxBytes = 64 * mebibyte,
  blockBytes = 512 * 1024,
  onFetch = () => {},
}: ReaderOptions = {}) {
  const store = createByteStore(maxBytes)

  function source({ url, key, size, start, end }: AssetBlock) {
    const whole = store.touch(url)
    if (whole) return whole.subarray(start, end)

    const block = store.touch(key)
    if (block) return block

    const bytes = read(url, size, start, end)
    onFetch(bytes.length)
    if (bytes.length === size) {
      store.remember(url, bytes)

      return bytes.subarray(start, end)
    }

    if (bytes.length !== end - start) throw Error('Fichier du jeu incomplet.')

    store.remember(key, bytes)

    return bytes
  }

  function readFile(
    file: TemporaryAsset,
    target: Uint8Array,
    offset: number,
    length: number,
    position: number,
  ) {
    const total = Math.max(0, Math.min(length, file.size - position))
    let copied = 0
    while (copied < total) {
      const place = locate(file, position + copied, blockBytes)
      const block = blockAt(place, place.start)
      const from = place.start - block.start
      const size = Math.min(
        total - copied,
        place.count,
        block.end - place.start,
      )
      target.set(source(block).subarray(from, from + size), offset + copied)
      copied += size
    }

    return total
  }

  const options = { fetchBlock, maxBytes, blockBytes, onFetch }

  return Object.assign(readFile, { prefetch: createPrefetch(store, options) })
}

export function mountTemporaryAssets(
  module: TemporaryModule,
  files: readonly (TemporaryAsset & { readonly path: string })[],
  { onFetch }: Pick<ReaderOptions, 'onFetch'> = {},
) {
  const read = createTemporaryAssetReader({ onFetch })
  const { FS: fileSystem } = module
  for (const file of files) {
    const path = `${ROOT}/${file.path}`
    fileSystem.mkdirTree(path.slice(0, path.lastIndexOf('/')))
    installAssetFile(fileSystem, path, file.size, (...request) =>
      read(file, ...request),
    )
  }

  fileSystem.mkdirTree(`${ROOT}/Saves`)

  return {
    prefetch: (entries: Iterable<AssetRead>, options?: PrefetchOptions) =>
      read.prefetch(entries, files, options),
  }
}
