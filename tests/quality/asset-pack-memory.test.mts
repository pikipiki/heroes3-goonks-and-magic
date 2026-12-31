import { afterEach, expect, it, vi } from 'vitest'
import { syncAssets } from '../../web/asset-cache.mjs'
import { freeMemory } from './memory-fixture.mts'

type PackedChunk = {
  url: string
  offset: number
  size: number
  packOffset: number
  packSize: number
  hash: string
}

type SimpleChunk = {
  offset: number
  size: number
  hash: string
}

type PackedFile = {
  path: string
  size: number
  hash: string
  chunks: PackedChunk[]
}

type WaitingFile = {
  path: string
  url: string
  size: number
  hash: string
  chunks: SimpleChunk[]
}

type ManifestFile = PackedFile | WaitingFile

type Slice = (
  this: Uint8Array,
  start?: number,
  end?: number,
) => Uint8Array<ArrayBuffer>

declare const Uint8Array: {
  new (length: number): Uint8Array<ArrayBuffer>
  prototype: {
    slice: Slice & { mockClear: () => void }
  }
}

const packSize = 1000
const nativeSlice = Uint8Array.prototype.slice

afterEach(() => vi.restoreAllMocks())

const packedFile: (index: number) => ManifestFile = (index) => ({
  path: `Maps/${index}.h3m`,
  size: 10,
  hash: 'v1',
  chunks: [
    {
      url: '/pack',
      offset: 0,
      size: 10,
      packOffset: index * 10,
      packSize,
      hash: 'same',
    },
  ],
})

function watchPack(): WeakRef<Uint8Array>[] {
  const packs: WeakRef<Uint8Array>[] = []

  vi.spyOn<{ slice: Slice }, 'slice'>(
    Uint8Array.prototype,
    'slice',
  ).mockImplementation(function (
    this: Uint8Array,
    ...range: Parameters<Slice>
  ): Uint8Array<ArrayBuffer> {
    if (this.length === packSize) packs.push(new WeakRef(this))

    return nativeSlice.apply(this, range)
  })

  return packs
}

it('forgets a pack once its last file has been read', async () => {
  const packs = watchPack()
  const { promise: lastAnswer, resolve: answerLast } =
    Promise.withResolvers<Response>()
  const waiting: WaitingFile = {
    path: 'Data/last.bin',
    url: '/last',
    size: 1,
    hash: 'v1',
    chunks: [{ offset: 0, size: 1, hash: 'same' }],
  }
  const finished = syncAssets({
    manifest: { files: [0, 1, 2].map(packedFile).concat(waiting) },
    opfs: {
      list: async () => ({}),
      write: async () => {},
      flush: async () => {},
    },
    storage: { getItem: () => null, setItem: () => {} },
    digest: async () => 'same',
    fetcher: async (url) =>
      url === '/last' ? lastAnswer : new Response(new Uint8Array(packSize)),
  })

  await vi.waitFor(() => expect(packs).toHaveLength(3))
  Uint8Array.prototype.slice.mockClear()
  await freeMemory()

  expect(packs.filter((pack) => pack.deref())).toEqual([])

  answerLast(new Response(new Uint8Array(1)))

  await expect(finished).resolves.toEqual({
    downloaded: 31,
    reused: 0,
    files: 4,
  })
})
