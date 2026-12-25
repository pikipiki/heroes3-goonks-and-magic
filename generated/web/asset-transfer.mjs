const largestPack = 2 * 1024 * 1024
async function readParts(response, accept) {
  if (!response.body?.getReader) {
    accept(new Uint8Array(await response.arrayBuffer()))
    return
  }
  const reader = response.body.getReader()
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done || !value) break
      accept(value)
    }
  } finally {
    reader.releaseLock()
  }
}
async function receive(response, size, messages, onPart) {
  const bytes = new Uint8Array(size)
  let filled = 0
  await readParts(response, (part) => {
    if (filled + part.length > size) throw Error(messages.tooLong)
    bytes.set(part, filled)
    filled += part.length
    onPart(part.length)
  })
  if (filled !== size) throw Error(messages.tooShort)
  return bytes
}
export const damagedAsset = (path) =>
  `Données incomplètes ou altérées : ${path}`
function createPackReader(pending, request, { counts, emit }) {
  const packs = new Map()
  const uses = new Map()
  for (const { url, packSize } of pending.flatMap((file) => file.chunks))
    if (packSize) uses.set(url, (uses.get(url) || 0) + 1)
  async function download(pack, chunk, path) {
    const response = await request(chunk.url, path)
    const messages = {
      tooLong: 'Archive de données incorrecte',
      tooShort: 'Archive de données incomplète',
    }
    return receive(response, chunk.packSize, messages, (length) => {
      pack.loaded += length
      counts.received += length
      for (const update of pack.listeners) update()
      emit()
    })
  }
  function share(chunk, path) {
    const known = packs.get(chunk.url)
    if (known) return known
    const pack = { loaded: 0, listeners: new Set() }
    const shared = { pack, bytes: download(pack, chunk, path) }
    packs.set(chunk.url, shared)
    return shared
  }
  function release(url) {
    const left = uses.get(url)
    if (left && left > 1) uses.set(url, left - 1)
    else packs.delete(url)
  }
  return async (chunk, item) => {
    const { url, packOffset, packSize, size } = chunk
    const end = packOffset + size
    if (packOffset < 0 || end > packSize || packSize > largestPack)
      throw Error('Archive de données incorrecte')
    const { pack, bytes } = share(chunk, item.file)
    const base = item.loaded
    const update = () => {
      const ready = Math.min(size, pack.loaded - packOffset)
      item.loaded = base + Math.max(0, ready)
    }
    pack.listeners.add(update)
    if (pack.loaded >= end) item.state = 'unpack'
    update()
    emit()
    try {
      return (await bytes).slice(packOffset, end)
    } finally {
      pack.listeners.delete(update)
      release(url)
    }
  }
}
export function createAssetTransfer(pending, fetcher, progress) {
  const { counts, emit } = progress
  const request = async (url, path, headers = {}) => {
    const response = await fetcher(url, { headers })
    if (!response.ok)
      throw Error(`Téléchargement impossible : ${path} (${response.status})`)
    return response
  }
  const readPacked = createPackReader(pending, request, progress)
  function readItem(response, size, item) {
    const damaged = damagedAsset(item.file)
    const messages = { tooLong: damaged, tooShort: damaged }
    return receive(response, size, messages, (length) => {
      counts.received += length
      item.loaded += length
      emit()
    })
  }
  return (file, item) => {
    const isSplit = file.chunks.length > 1
    let whole
    async function download({ url, offset, size }) {
      if (url) return readItem(await request(url, file.path), size, item)
      if (!file.url) throw Error(`Téléchargement impossible : ${file.path}`)
      const end = offset + size
      const headers = isSplit
        ? { Range: `bytes=${offset}-${end - 1}` }
        : undefined
      const response = await request(file.url, file.path, headers)
      if (!isSplit || response.status !== 200)
        return readItem(response, size, item)
      whole = await readItem(response, file.size, item)
      return whole.slice(offset, end)
    }
    return (chunk) => {
      if (chunk.packSize) return readPacked(chunk, item)
      return whole && !chunk.url
        ? whole.slice(chunk.offset, chunk.offset + chunk.size)
        : download(chunk)
    }
  }
}
