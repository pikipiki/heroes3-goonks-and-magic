import { afterEach, expect, it, vi } from 'vitest'
import { syncAssets } from '../../web/asset-cache.mjs'
import { freeMemory } from './memory-fixture.mjs'

const packSize = 1000
const nativeSlice = Uint8Array.prototype.slice

afterEach(() => vi.restoreAllMocks())

const packedFile = (index) => ({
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

function watchPack() {
  const packs = []

  vi.spyOn(Uint8Array.prototype, 'slice').mockImplementation(function (
    ...range
  ) {
    if (this.length === packSize) packs.push(new WeakRef(this))

    return nativeSlice.apply(this, range)
  })

  return packs
}

it('forgets a pack once its last file has been read', async () => {
  const packs = watchPack()
  const { promise: lastAnswer, resolve: answerLast } = Promise.withResolvers()
  const waiting = {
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
