import { required } from '../../src/browser/required-value.mts'
import { afterEach, expect, it, vi } from 'vitest'
import {
  createTemporaryAssetReader,
  mountTemporaryAssets,
} from '../../web/temporary-assets.mjs'

import type { FetchRange } from '../../src/browser/temporary-asset-transport.mts'
import type { EngineFileSystem } from '../../src/browser/lazy-assets.mts'

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

it('prefetches blocks concurrently with reserve budgets, range fallbacks, deduplication and errors', async () => {
  const archive = {
    path: 'Data/main.lod',
    url: 'https://game.test/main.lod',
    size: 10,
    chunks: [{ offset: 0, size: 10 }],
  }
  const second = {
    path: 'Data/other.lod',
    url: 'https://game.test/other.lod',
    size: 10,
    chunks: [{ offset: 0, size: 10 }],
  }
  const third = {
    path: 'Data/tiny.txt',
    url: 'https://game.test/tiny.txt',
    size: 4,
    chunks: [{ offset: 0, size: 4 }],
  }
  const files = [archive, second, third]
  const onPlan = vi.fn()
  const onFetch = vi.fn()
  const fetchBlock = vi.fn<FetchRange>(async (url, size, start, end) => {
    if (url.includes('main')) return new Uint8Array(size)

    if (url.includes('other')) return new Uint8Array(end - start)

    throw new Error('network-fail')
  })
  const reader = createTemporaryAssetReader({
    fetchBlock,
    maxBytes: 24,
    blockBytes: 4,
    onFetch,
  })

  await reader.prefetch(
    [
      ['Data/missing.lod', 0],
      ['Data/main.lod', 99],
      ['Data/main.lod', 0],
      ['Data/main.lod', 0],
      ['Data/main.lod', 4],
      ['Data/other.lod', 0],
    ],
    files,
    { concurrency: 2, reserveBytes: 0, trackProgress: true, onPlan },
  )

  expect(onPlan).toHaveBeenCalledWith(12)

  await reader.prefetch([['Data/tiny.txt', 0]], files, {
    reserveBytes: 0,
    trackProgress: false,
  })

  await expect(
    reader.prefetch([['Data/tiny.txt', 0]], files, {
      reserveBytes: 0,
      trackProgress: true,
    }),
  ).rejects.toThrow('network-fail')

  const reserveReader = createTemporaryAssetReader({
    fetchBlock: async (url, size, start, end) =>
      url.includes('main') ? new Uint8Array(size) : new Uint8Array(end - start),
    maxBytes: 10,
    blockBytes: 4,
  })

  await reserveReader.prefetch(
    [
      ['Data/main.lod', 0],
      ['Data/main.lod', 4],
      ['Data/other.lod', 0],
    ],
    files,
    { concurrency: 1, reserveBytes: 2, trackProgress: false },
  )
  await reserveReader.prefetch(
    [
      ['Data/other.lod', 0],
      ['Data/other.lod', 4],
    ],
    files,
    { concurrency: 1, reserveBytes: 6, trackProgress: false },
  )
})

it('uses default fetchBinary for 200/206/error responses and mounts files via mountTemporaryAssets', async () => {
  const halfMiB = 512 * 1024

  vi.stubGlobal(
    'fetch',
    vi
      .fn()
      .mockResolvedValueOnce({
        status: 200,
        arrayBuffer: async () => new Uint8Array([1, 2, 3, 4]).buffer,
        headers: new Headers(),
      })
      .mockResolvedValueOnce({
        status: 206,
        arrayBuffer: async () => new Uint8Array(halfMiB).buffer,
        headers: new Headers({
          'Content-Range': `bytes 0-${halfMiB - 1}/${halfMiB * 2}`,
        }),
      })
      .mockResolvedValueOnce({
        status: 500,
        arrayBuffer: async () => new Uint8Array(0).buffer,
        headers: new Headers(),
      }),
  )

  const nodes = new Map<
    string,
    ReturnType<EngineFileSystem['lookupPath']>['node']
  >()
  const fakeFs = {
    mkdirTree: vi.fn(),
    writeFile(path: string) {
      nodes.set(path, {
        stream_ops: { read: vi.fn(), write: vi.fn(), mmap: vi.fn() },
        node_ops: { setattr: vi.fn() },
      })
    },
    lookupPath: (path: string) => ({
      node: required(nodes.get(path), 'mounted file'),
    }),
  }
  const files = [
    {
      path: 'Data/a.txt',
      url: 'https://game.test/a.txt',
      size: 4,
      chunks: [{ offset: 0, size: 4 }],
    },
    {
      path: 'Data/b.lod',
      url: 'https://game.test/b.lod',
      size: halfMiB * 2,
      chunks: [{ offset: 0, size: halfMiB * 2 }],
    },
    {
      path: 'Data/c.txt',
      url: 'https://game.test/c.txt',
      size: 4,
      chunks: [{ offset: 0, size: 4 }],
    },
  ]
  const mounted = mountTemporaryAssets({ FS: fakeFs }, files)

  await mounted.prefetch([['Data/a.txt', 0]], { reserveBytes: 0 })
  await mounted.prefetch([['Data/b.lod', 0]], {
    reserveBytes: 0,
    trackProgress: true,
  })

  await expect(
    mounted.prefetch([['Data/c.txt', 0]], { reserveBytes: 0 }),
  ).rejects.toThrow('indisponible')

  const out = new Uint8Array(4)

  const mountedText = required(
    nodes.get('/home/web_user/.local/share/vcmi/Data/a.txt'),
    'mounted text',
  )

  expect(mountedText.stream_ops.read({}, out, 0, 4, 0)).toBe(4)
  expect([...out]).toEqual([1, 2, 3, 4])
})

it('replaces cached part blocks with whole packs, handles rejected chained downloads and mid-flight cache growth', async () => {
  const makeArchive = (name: string) => ({
    path: `Data/${name}.lod`,
    url: `https://game.test/${name}.lod`,
    size: 10,
    chunks: [{ offset: 0, size: 10 }],
  })

  const main = makeArchive('main')
  const other = makeArchive('other')
  const extra = makeArchive('extra')
  const nameless = {
    url: 'https://game.test/nameless.bin',
    size: 4,
    chunks: [{ offset: 0, size: 4 }],
  }

  let nestedDone = false
  let reader: ReturnType<typeof createTemporaryAssetReader>

  reader = createTemporaryAssetReader({
    maxBytes: 20,
    blockBytes: 4,
    read: (url, size, start, end) => {
      if (url.includes('nameless') && !nestedDone) {
        nestedDone = true
        reader(nameless, new Uint8Array(4), 0, 4, 0)
      }

      return new Uint8Array(end - start)
    },
    fetchBlock: async (url, size, start, end) => {
      if (url.includes('main')) return new Uint8Array(size)

      if (url.includes('other')) return new Uint8Array(1)

      return new Uint8Array(end - start)
    },
  })
  reader(nameless, new Uint8Array(4), 0, 4, 0)
  reader(main, new Uint8Array(4), 0, 4, 0)
  await reader.prefetch(
    [
      ['Data/main.lod', 4],
      ['Data/other.lod', 0],
    ],
    [main, other],
    { concurrency: 1, reserveBytes: 0, trackProgress: false },
  )

  let firstCall = true
  const chained = createTemporaryAssetReader({
    maxBytes: 20,
    blockBytes: 4,
    read: (url, size, start, end) => new Uint8Array(end - start),
    fetchBlock: async (url, size, start, end) => {
      if (url.includes('main') && firstCall) {
        firstCall = false

        throw new Error('transient')
      }

      if (url.includes('other')) {
        chained(extra, new Uint8Array(4), 0, 4, 0)
        chained(extra, new Uint8Array(4), 0, 4, 4)
        chained(nameless, new Uint8Array(4), 0, 4, 0)
        chained(main, new Uint8Array(4), 0, 4, 0)
      }

      return new Uint8Array(end - start)
    },
  })

  await chained.prefetch(
    [
      ['Data/main.lod', 0],
      ['Data/main.lod', 4],
      ['Data/other.lod', 0],
      ['Data/extra.lod', 8],
    ],
    [main, other, extra],
    { concurrency: 2, reserveBytes: 4, trackProgress: false },
  )

  expect(firstCall).toBe(false)
})
