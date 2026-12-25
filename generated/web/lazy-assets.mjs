const mebibyte = 1024 * 1024
const largestRetainedRead = 8 * mebibyte
const gameFolder = '/home/web_user/.local/share/vcmi/'
export function readBlobBlock(blob) {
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
function createBlockStore(maxBytes, stats) {
  const blocks = new Map()
  const prefixes = new WeakMap()
  let nextFile = 0
  let bytes = 0
  function prefix(file) {
    const known = prefixes.get(file)
    if (known) return known
    const created = `${++nextFile}:`
    prefixes.set(file, created)
    return created
  }
  function touch(key) {
    const part = blocks.get(key)
    if (part) {
      blocks.delete(key)
      blocks.set(key, part)
    }
    return part
  }
  function remove(key) {
    bytes -= blocks.get(key)?.length ?? 0
    blocks.delete(key)
  }
  function remember(key, part) {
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
  function rememberWhole(file, part) {
    if (part.length > maxBytes) return
    const base = prefix(file)
    for (const key of blocks.keys()) if (key.startsWith(base)) remove(key)
    remember(`${base}whole`, part)
  }
  return {
    remember,
    rememberWhole,
    touch,
    blockKey: (file, index) => prefix(file) + index,
    whole: (file) => touch(`${prefix(file)}whole`),
  }
}
function createPrefetch(store, maxBytes) {
  const prefetches = new WeakMap()
  let queue = Promise.resolve()
  async function load(file) {
    if (store.whole(file)) return
    const buffer = await file.arrayBuffer?.()
    if (buffer && buffer.byteLength === file.size)
      store.rememberWhole(file, new Uint8Array(buffer))
  }
  return (file) => {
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
} = {}) {
  if (blockBytes < 1 || maxBytes < blockBytes)
    throw Error('Invalid asset cache budget')
  const stats = {
    maxBytes,
    blockBytes,
    residentBytes: 0,
    peakBytes: 0,
    hits: 0,
    misses: 0,
  }
  const store = createBlockStore(maxBytes, stats)
  function block(file, index) {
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
  function readBlocks(file, ...request) {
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
    read(file, ...request) {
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
export function installLazyAssets(module, files) {
  const probe = Uint8Array.from(Array(256).keys())
  const actual = readBlobBlock(new Blob([probe]))
  if (!probe.every((value, index) => actual[index] === value))
    throw Error('Local asset reads are not byte-exact')
  const { FS: fileSystem } = module
  const cache = createAssetBlockCache()
  const blobs = new Map()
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
export async function prefetchGameAssets(module, paths = []) {
  for (const path of paths) {
    const complete = path.startsWith('/') ? path : gameFolder + path
    await module.prefetchLazyAsset?.(complete).catch(() => {})
  }
}
export function installAssetFile(fileSystem, path, size, read) {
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
