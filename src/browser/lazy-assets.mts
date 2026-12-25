interface AssetFile {
  readonly size: number
  readonly slice: (start: number, end: number) => Blob
  readonly arrayBuffer?: () => Promise<ArrayBuffer>
}

type ReadBlock = (blob: Blob) => Uint8Array

interface CacheOptions {
  readonly maxBytes?: number
  readonly blockBytes?: number
  readonly read?: ReadBlock
}

interface CacheStats {
  readonly maxBytes: number
  readonly blockBytes: number
  residentBytes: number
  peakBytes: number
  hits: number
  misses: number
}

type ReadAsset = (
  target: Uint8Array,
  offset: number,
  length: number,
  position: number,
) => number

interface StreamOperations {
  read: (stream: unknown, ...request: Parameters<ReadAsset>) => number
  write: (...request: unknown[]) => unknown
  mmap: (...request: unknown[]) => unknown
}

interface NodeOperations {
  setattr: (node: unknown, attributes: { readonly size?: number }) => unknown
}

interface FileNode {
  contents?: Uint8Array
  usedBytes?: number
  stream_ops: StreamOperations
  node_ops: NodeOperations
  goonkMaterialize?: (copy?: boolean) => void
}

export interface EngineFileSystem {
  readonly writeFile: (path: string, contents: Uint8Array) => void
  readonly lookupPath: (path: string) => { readonly node: FileNode }
}

interface AssetModule {
  readonly FS: EngineFileSystem
  goonkAssetCache?: CacheStats
  isLazyAsset?: (path: string) => boolean
  installLazyAsset?: (path: string, file: { readonly blob: AssetFile }) => void
  prefetchLazyAsset?: (path: string) => Promise<void>
}

const mebibyte = 1024 * 1024
const largestRetainedRead = 8 * mebibyte
const gameFolder = '/home/web_user/.local/share/vcmi/'

export function readBlobBlock(blob: Blob) {
  const address = URL.createObjectURL(new Blob([new Uint8Array([0]), blob]))
  try {
    const request = new XMLHttpRequest()
    request.open('GET', address, false)
    request.overrideMimeType('text/plain; charset=x-user-defined')
    request.send()
    if (request.status !== 200)
      throw Error(`Local asset read failed: ${request.status}`)

    const text = request.responseText
    const bytes = new Uint8Array(Math.max(0, text.length - 1))
    for (let index = 0; index < text.length; index++)
      bytes[index] = text.charCodeAt(index + 1) & 255

    if (bytes.length !== blob.size) throw Error('Incomplete local asset read')

    return bytes
  } finally {
    URL.revokeObjectURL(address)
  }
}

function createBlockStore(maxBytes: number, stats: CacheStats) {
  const blocks = new Map<string, Uint8Array>()
  const prefixes = new WeakMap<AssetFile, string>()
  let nextFile = 0
  let bytes = 0

  function prefix(file: AssetFile) {
    const known = prefixes.get(file)
    if (known) return known

    const created = `${++nextFile}:`
    prefixes.set(file, created)

    return created
  }

  function touch(key: string) {
    const part = blocks.get(key)
    if (part) {
      blocks.delete(key)
      blocks.set(key, part)
    }

    return part
  }

  function remove(key: string) {
    bytes -= blocks.get(key)?.length ?? 0
    blocks.delete(key)
  }

  function remember(key: string, part: Uint8Array) {
    if (part.length > maxBytes) return

    remove(key)
    for (const oldest of blocks.keys()) {
      if (bytes + part.length <= maxBytes) break

      remove(oldest)
    }

    blocks.set(key, part)
    bytes += part.length
    stats.residentBytes = bytes
    stats.peakBytes = Math.max(stats.peakBytes, bytes)
  }

  function rememberWhole(file: AssetFile, part: Uint8Array) {
    if (part.length > maxBytes) return

    const base = prefix(file)
    for (const key of blocks.keys()) if (key.startsWith(base)) remove(key)

    remember(`${base}whole`, part)
  }

  return {
    remember,
    rememberWhole,
    touch,
    blockKey: (file: AssetFile, index: number) => prefix(file) + index,
    whole: (file: AssetFile) => touch(`${prefix(file)}whole`),
  }
}

type BlockStore = ReturnType<typeof createBlockStore>

function createPrefetch(store: BlockStore, maxBytes: number) {
  const prefetches = new WeakMap<AssetFile, Promise<void>>()
  let queue = Promise.resolve()

  async function load(file: AssetFile) {
    if (store.whole(file)) return

    const buffer = await file.arrayBuffer?.()
    if (buffer && buffer.byteLength === file.size)
      store.rememberWhole(file, new Uint8Array(buffer))
  }

  return (file?: AssetFile | null) => {
    if (
      !file ||
      !Number.isFinite(file.size) ||
      file.size > maxBytes ||
      store.whole(file)
    )
      return Promise.resolve()

    const running = prefetches.get(file)
    if (running) return running

    const task = queue.then(() => load(file)).catch(() => {})
    prefetches.set(file, task)
    queue = task.finally(() => prefetches.delete(file))

    return task
  }
}

export function createAssetBlockCache({
  maxBytes = 16 * mebibyte,
  blockBytes = 64 * 1024,
  read = readBlobBlock,
}: CacheOptions = {}) {
  if (blockBytes < 1 || maxBytes < blockBytes)
    throw Error('Invalid asset cache budget')

  const stats: CacheStats = {
    maxBytes,
    blockBytes,
    residentBytes: 0,
    peakBytes: 0,
    hits: 0,
    misses: 0,
  }
  const store = createBlockStore(maxBytes, stats)

  function block(file: AssetFile, index: number) {
    const key = store.blockKey(file, index)
    const hot = store.touch(key)
    if (hot) {
      stats.hits++

      return hot
    }

    stats.misses++
    const start = index * blockBytes
    const part = read(
      file.slice(start, Math.min(file.size, start + blockBytes)),
    )
    store.remember(key, part)

    return part
  }

  function readBlocks(file: AssetFile, ...request: Parameters<ReadAsset>) {
    const [target, offset, count, position] = request
    let copied = 0
    while (copied < count) {
      const place = position + copied
      const part = block(file, Math.floor(place / blockBytes))
      const start = place % blockBytes
      const size = Math.min(count - copied, part.length - start)
      if (size <= 0) throw Error('Invalid asset block')

      target.set(part.subarray(start, start + size), offset + copied)
      copied += size
    }

    return copied
  }

  return {
    stats,
    prefetch: createPrefetch(store, maxBytes),
    read(file: AssetFile, ...request: Parameters<ReadAsset>) {
      const [target, offset, length, position] = request
      const count = Math.max(0, Math.min(length, file.size - position))
      if (!count) return 0

      const whole = store.whole(file)
      if (whole) {
        target.set(whole.subarray(position, position + count), offset)
        stats.hits++

        return count
      }

      if (count <= blockBytes * 2)
        return readBlocks(file, target, offset, count, position)

      const part = read(file.slice(position, position + count))
      target.set(part, offset)
      if (position === 0 && count === file.size && count <= largestRetainedRead)
        store.rememberWhole(file, part)

      return count
    },
  }
}

export function installLazyAssets(
  module: AssetModule,
  files: ReadonlySet<string>,
) {
  const probe = Uint8Array.from(Array(256).keys())
  const actual = readBlobBlock(new Blob([probe]))
  if (!probe.every((value, index) => actual[index] === value))
    throw Error('Local asset reads are not byte-exact')

  const { FS: fileSystem } = module
  const cache = createAssetBlockCache()
  const blobs = new Map<string, AssetFile>()
  module.goonkAssetCache = cache.stats
  module.isLazyAsset = (path) => files.has(path)
  module.installLazyAsset = (path, { blob }) => {
    blobs.set(path, blob)
    installAssetFile(fileSystem, path, blob.size, (...request) =>
      cache.read(blob, ...request),
    )
  }
  module.prefetchLazyAsset = async (path) => {
    const blob = blobs.get(path)
    if (blob) await cache.prefetch(blob)
  }
  if (typeof window !== 'undefined')
    window.goonkPrefetchLazyAsset = module.prefetchLazyAsset
}

export async function prefetchGameAssets(
  module: Pick<AssetModule, 'prefetchLazyAsset'>,
  paths: readonly string[] = [],
) {
  for (const path of paths) {
    const complete = path.startsWith('/') ? path : gameFolder + path
    await module.prefetchLazyAsset?.(complete).catch(() => {})
  }
}

export function installAssetFile(
  fileSystem: EngineFileSystem,
  path: string,
  size: number,
  read: ReadAsset,
) {
  fileSystem.writeFile(path, new Uint8Array(0))
  const { node } = fileSystem.lookupPath(path)
  const { stream_ops: originalStream, node_ops: originalNode } = node
  node.usedBytes = size

  const materialize = (copy = true) => {
    if (!node.goonkMaterialize) return

    const contents = new Uint8Array(copy ? size : 0)
    if (copy) read(contents, 0, contents.length, 0)

    node.contents = contents
    node.usedBytes = contents.length
    node.stream_ops = originalStream
    node.node_ops = originalNode
    delete node.goonkMaterialize
  }

  node.goonkMaterialize = materialize
  node.node_ops = {
    ...originalNode,
    setattr: (target, attributes) => {
      if (attributes.size !== undefined) materialize(attributes.size !== 0)

      return originalNode.setattr(target, attributes)
    },
  }
  node.stream_ops = {
    ...originalStream,
    read: (stream, ...request) =>
      node.goonkMaterialize
        ? read(...request)
        : originalStream.read(stream, ...request),
    write: (...request) => {
      materialize()

      return originalStream.write(...request)
    },
    mmap: (...request) => {
      materialize()

      return originalStream.mmap(...request)
    },
  }
}
