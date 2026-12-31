import type { AssetItem, AssetProgress } from './asset-progress.mjs'

interface ChunkRange {
  readonly offset: number
  readonly size: number
  readonly hash: string
}

interface PackedChunk extends ChunkRange {
  readonly url: string
  readonly packOffset: number
  readonly packSize: number
}

interface PlainChunk extends ChunkRange {
  readonly url?: string
  readonly packSize?: undefined
}

export type AssetChunk = PackedChunk | PlainChunk

export interface ManifestFile {
  readonly path: string
  readonly url?: string | undefined
  readonly size: number
  readonly hash: string
  readonly chunks: readonly AssetChunk[]
}

interface PartReader {
  readonly read: () => Promise<{
    done: boolean
    value?: Uint8Array | undefined
  }>
  readonly releaseLock: () => void
}

interface AssetResponse {
  readonly ok: boolean
  readonly status: number
  readonly body?: { readonly getReader?: () => PartReader } | null
  readonly arrayBuffer: () => Promise<ArrayBuffer>
}

export type FetchAsset = (
  url: string,
  options: { readonly headers: Record<string, string> },
) => Promise<AssetResponse | { readonly ok: false; readonly status: number }>

interface Pack {
  loaded: number
  readonly listeners: Set<() => void>
}

interface SharedPack {
  readonly pack: Pack
  readonly bytes: Promise<Uint8Array<ArrayBuffer>>
}

const largestPack = 2 * 1024 * 1024

async function readParts(
  response: AssetResponse,
  accept: (part: Uint8Array) => void,
) {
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

async function receive(
  response: AssetResponse,
  size: number,
  messages: { readonly tooLong: string; readonly tooShort: string },
  onPart: (length: number) => void,
) {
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

export const damagedAsset = (path: string) =>
  `Données incomplètes ou altérées : ${path}`

type RequestAsset = (
  url: string,
  path: string,
  headers?: Record<string, string>,
) => Promise<AssetResponse>

function createPackReader(
  pending: readonly ManifestFile[],
  request: RequestAsset,
  { counts, emit }: AssetProgress,
) {
  const packs = new Map<string, SharedPack>()
  const uses = new Map<string, number>()
  for (const { url, packSize } of pending.flatMap((file) => file.chunks))
    if (packSize) uses.set(url, (uses.get(url) || 0) + 1)

  async function download(pack: Pack, chunk: PackedChunk, path: string) {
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

  function share(chunk: PackedChunk, path: string): SharedPack {
    const known = packs.get(chunk.url)
    if (known) return known

    const pack: Pack = { loaded: 0, listeners: new Set() }
    const shared = { pack, bytes: download(pack, chunk, path) }
    packs.set(chunk.url, shared)

    return shared
  }

  function release(url: string) {
    const left = uses.get(url)
    if (left && left > 1) uses.set(url, left - 1)
    else packs.delete(url)
  }

  return async (chunk: PackedChunk, item: AssetItem) => {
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

export function createAssetTransfer(
  pending: readonly ManifestFile[],
  fetcher: FetchAsset,
  progress: AssetProgress,
) {
  const { counts, emit } = progress

  const request: RequestAsset = async (url, path, headers = {}) => {
    const response = await fetcher(url, { headers })
    if (!response.ok)
      throw Error(`Téléchargement impossible : ${path} (${response.status})`)

    return response
  }

  const readPacked = createPackReader(pending, request, progress)

  function readItem(response: AssetResponse, size: number, item: AssetItem) {
    const damaged = damagedAsset(item.file)
    const messages = { tooLong: damaged, tooShort: damaged }

    return receive(response, size, messages, (length) => {
      counts.received += length
      item.loaded += length
      emit()
    })
  }

  return (file: ManifestFile, item: AssetItem) => {
    const isSplit = file.chunks.length > 1
    let whole: Uint8Array<ArrayBuffer> | undefined

    async function download({
      url,
      offset,
      size,
    }: Pick<AssetChunk, 'url' | 'offset' | 'size'>) {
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

    return (chunk: AssetChunk) => {
      if (chunk.packSize) return readPacked(chunk, item)

      return whole && !chunk.url
        ? whole.slice(chunk.offset, chunk.offset + chunk.size)
        : download(chunk)
    }
  }
}
