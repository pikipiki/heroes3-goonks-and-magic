import { it, expect, vi, afterEach } from 'vitest'
import {
  readBlobBlock,
  createAssetBlockCache,
  installLazyAssets,
  prefetchGameAssets,
  installAssetFile,
} from '../../web/lazy-assets.mjs'

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  delete window.goonkPrefetchLazyAsset
})

function stubBinaryXhr(handler) {
  vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock')
  vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
  vi.stubGlobal(
    'XMLHttpRequest',
    class MockXhr {
      open() {}
      overrideMimeType() {}
      send() {
        const result = handler()

        this.status = result.status
        this.responseText = result.responseText
      }
    },
  )
}

function makeFakeBlob(bytes, extra = {}) {
  return {
    size: bytes.length,
    slice(start, end) {
      return bytes.subarray(start, end)
    },
    arrayBuffer: extra.arrayBuffer || (async () => bytes.buffer.slice(0)),
  }
}

it('reads binary blobs via XHR sentinel and rejects bad status or incomplete reads', () => {
  stubBinaryXhr(() => ({ status: 200, responseText: '\x00AB' }))

  expect([...readBlobBlock(new Blob([new Uint8Array([65, 66])]))]).toEqual([
    65, 66,
  ])

  stubBinaryXhr(() => ({ status: 404, responseText: '' }))

  expect(() => readBlobBlock(new Blob(['a']))).toThrow('404')

  stubBinaryXhr(() => ({ status: 200, responseText: '\x00A' }))

  expect(() => readBlobBlock(new Blob(['ABC']))).toThrow('Incomplete')
})

it('caches blocks with LRU eviction, whole-file reads, prefetch serialization and error guards', async () => {
  expect(() => createAssetBlockCache({ blockBytes: 0, maxBytes: 8 })).toThrow(
    'Invalid asset cache budget',
  )
  expect(() => createAssetBlockCache({ blockBytes: 10, maxBytes: 5 })).toThrow(
    'Invalid asset cache budget',
  )

  const cache = createAssetBlockCache({
    maxBytes: 12,
    blockBytes: 3,
    read: (slice) => new Uint8Array(slice),
  })
  const fileOne = makeFakeBlob(new Uint8Array([1, 2, 3, 4, 5, 6, 7]))
  const fileTwo = makeFakeBlob(new Uint8Array([9, 8, 7, 6, 5, 4]))
  const target = new Uint8Array(10)

  expect(cache.read(fileOne, target, 0, 0, 0)).toBe(0)
  expect(cache.read(fileOne, target, 0, 5, 1)).toBe(5)
  expect([...target.subarray(0, 5)]).toEqual([2, 3, 4, 5, 6])
  expect(cache.read(fileOne, target, 0, 2, 0)).toBe(2)
  expect(cache.stats.hits).toBeGreaterThan(0)

  expect(cache.read(fileTwo, target, 0, 6, 0)).toBe(6)
  expect(cache.read(fileOne, target, 0, 7, 0)).toBe(7)
  expect([...target.subarray(0, 7)]).toEqual([1, 2, 3, 4, 5, 6, 7])
  expect(cache.read(fileOne, target, 0, 3, 2)).toBe(3)

  const huge = makeFakeBlob(new Uint8Array(14))

  expect(cache.read(huge, new Uint8Array(14), 0, 14, 0)).toBe(14)
  expect(cache.read(huge, new Uint8Array(8), 0, 7, 1)).toBe(7)

  await cache.prefetch(null)
  await cache.prefetch(huge)
  await cache.prefetch(fileOne)

  let releaseBuffer
  const pendingFile = makeFakeBlob(new Uint8Array([4, 5, 6, 7]), {
    arrayBuffer: () =>
      new Promise((resolve) => {
        releaseBuffer = resolve
      }),
  })
  const firstPrefetch = cache.prefetch(pendingFile)

  expect(cache.prefetch(pendingFile)).toBe(firstPrefetch)

  const queuedAlreadyWhole = makeFakeBlob(new Uint8Array([1, 2, 3, 4, 5, 6, 7]))
  const secondPrefetch = cache.prefetch(queuedAlreadyWhole)
  const wrongSizeFile = makeFakeBlob(new Uint8Array([1, 2, 3]), {
    arrayBuffer: async () => new Uint8Array([1]).buffer,
  })
  const thirdPrefetch = cache.prefetch(wrongSizeFile)
  const failingFile = makeFakeBlob(new Uint8Array([1, 2]), {
    arrayBuffer: async () => {
      throw new Error('io-error')
    },
  })
  const fourthPrefetch = cache.prefetch(failingFile)

  await Promise.resolve()
  cache.read(queuedAlreadyWhole, new Uint8Array(7), 0, 7, 0)
  releaseBuffer(new Uint8Array([4, 5, 6, 7]).buffer)
  await Promise.all([
    firstPrefetch,
    secondPrefetch,
    thirdPrefetch,
    fourthPrefetch,
  ])

  const oversizeBlockCache = createAssetBlockCache({
    maxBytes: 4,
    blockBytes: 4,
    read: () => new Uint8Array([1, 2, 3, 4, 5, 6]),
  })

  expect(oversizeBlockCache.read(fileTwo, new Uint8Array(4), 0, 4, 0)).toBe(4)

  const brokenCache = createAssetBlockCache({
    maxBytes: 8,
    blockBytes: 4,
    read: () => new Uint8Array(0),
  })

  expect(() => brokenCache.read(fileTwo, target, 0, 2, 0)).toThrow(
    'Invalid asset block',
  )
})

it('installs lazy assets, validates byte-exact probes, prefetches paths and materializes FS nodes', async () => {
  stubBinaryXhr(() => ({
    status: 200,
    responseText: '\x00' + 'A'.repeat(256),
  }))

  expect(() => installLazyAssets({}, new Set())).toThrow('byte-exact')

  const byteString =
    '\x00' +
    Array.from({ length: 256 }, (unused, idx) => String.fromCharCode(idx)).join(
      '',
    )

  stubBinaryXhr(() => ({ status: 200, responseText: byteString }))

  const nodes = new Map()
  const originalOps = {
    read: vi.fn(() => 99),
    write: vi.fn(() => 5),
    mmap: vi.fn(() => ({ ptr: 1 })),
  }
  const originalNodeOps = { setattr: vi.fn(() => 0) }
  const fakeFs = {
    writeFile(path) {
      nodes.set(path, {
        stream_ops: { ...originalOps },
        node_ops: { ...originalNodeOps },
      })
    },
    lookupPath(path) {
      return { node: nodes.get(path) }
    },
  }
  const mod = { FS: fakeFs }

  installLazyAssets(mod, new Set(['/data/a.lod']))

  expect(mod.isLazyAsset('/data/a.lod')).toBe(true)
  expect(window.goonkPrefetchLazyAsset).toBe(mod.prefetchLazyAsset)

  const blob = makeFakeBlob(new Uint8Array([10, 20, 30]))

  mod.installLazyAsset('/data/a.lod', { blob })
  await mod.prefetchLazyAsset('/data/missing.lod')
  await mod.prefetchLazyAsset('/data/a.lod')

  const node = nodes.get('/data/a.lod')
  const lazyRead = node.stream_ops.read
  const out = new Uint8Array(3)

  expect(lazyRead({}, out, 0, 3, 0)).toBe(3)
  expect([...out]).toEqual([10, 20, 30])

  node.node_ops.setattr(node, {})
  node.node_ops.setattr(node, { size: 0 })

  expect(node.contents.length).toBe(0)
  expect(lazyRead({}, out, 0, 3, 0)).toBe(99)

  const secondRead = vi.fn((buf) => buf.set([7, 8]))

  installAssetFile(fakeFs, '/data/b.lod', 2, secondRead)

  const nodeB = nodes.get('/data/b.lod')
  const matRef = nodeB.goonkMaterialize

  expect(nodeB.stream_ops.write({}, new Uint8Array(1), 0, 1, 0)).toBe(5)

  matRef()

  installAssetFile(fakeFs, '/data/c.lod', 2, secondRead)

  const nodeC = nodes.get('/data/c.lod')

  expect(nodeC.stream_ops.mmap({}, 2, 0, 0, 0)).toEqual({ ptr: 1 })

  await prefetchGameAssets(mod)
  await prefetchGameAssets(
    {
      prefetchLazyAsset: vi.fn(async () => {
        throw new Error('skip')
      }),
    },
    ['Data/a.lod', '/abs/b.lod'],
  )

  const savedWin = globalThis.window

  vi.stubGlobal('window', undefined)
  installLazyAssets({ FS: fakeFs }, new Set())
  vi.stubGlobal('window', savedWin)
})
