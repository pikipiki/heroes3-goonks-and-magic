import { it, expect, vi, afterEach } from 'vitest'
import { ROOT, syncAssets } from '../../web/asset-cache.mjs'

import { required } from '../../src/browser/required-value.mts'

import type {
  AssetChunk,
  FetchAsset,
  ManifestFile,
} from '../../src/browser/asset-transfer.mts'
import type { SyncProgress } from '../../src/browser/asset-progress.mts'

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

function makeMemoryStorage(
  initial: Record<string, string> = {},
): Pick<Storage, 'getItem' | 'setItem'> {
  const map = new Map(Object.entries(initial))

  return {
    getItem: (key) =>
      map.has(key) ? required(map.get(key), 'stored key') : null,
    setItem: (key, value) => map.set(key, value),
  }
}

function unexpectedBuffer(): never {
  throw new Error('Unexpected non-streaming asset read')
}

function makeStreamResponse(
  chunks: Uint8Array[],
  status = 200,
  isOk = true,
): Awaited<ReturnType<FetchAsset>> {
  let index = 0

  return {
    ok: isOk,
    status,
    arrayBuffer: unexpectedBuffer,
    body: {
      getReader: () => ({
        read: async () =>
          index < chunks.length
            ? { done: false, value: chunks[index++] }
            : { done: true, value: undefined },
        releaseLock: vi.fn(),
      }),
    },
  }
}

function makeSampleManifest(): { files: ManifestFile[] } {
  return {
    files: [
      { path: 'Data/empty.bin', size: 0, hash: 'e', chunks: [] },
      {
        path: 'Data/multi.bin',
        url: '/multi.bin',
        size: 6,
        hash: 'm',
        chunks: [
          { offset: 0, size: 3, hash: '1-2-3' },
          { offset: 3, size: 3, hash: '4-5-6' },
        ],
      },
      {
        path: 'Mods/p1.bin',
        size: 2,
        hash: 'p1',
        chunks: [
          {
            url: '/pack.bin',
            offset: 0,
            size: 2,
            packOffset: 0,
            packSize: 4,
            hash: '10-20',
          },
        ],
      },
      {
        path: 'Mods/p2.bin',
        size: 2,
        hash: 'p2',
        chunks: [
          {
            url: '/pack.bin',
            offset: 0,
            size: 2,
            packOffset: 2,
            packSize: 4,
            hash: '30-40',
          },
        ],
      },
      {
        path: 'Mp3/solo.bin',
        size: 2,
        hash: 's1',
        chunks: [{ url: '/solo.bin', offset: 0, size: 2, hash: '9-8' }],
      },
    ],
  }
}

it('validates manifest paths, reuses cached files and removes obsolete mods', async () => {
  const opfs = {
    list: vi.fn(async () => ({ [`${ROOT}/Data/a.bin`]: { length: 4 } })),
    write: vi.fn(async () => {}),
    flush: vi.fn(async () => {}),
    unlink: vi.fn(async () => {}),
  }
  const storage = makeMemoryStorage({
    'heroes-goonk.asset-index.v1': JSON.stringify({
      'Data/a.bin': { hash: 'h1', size: 4 },
    }),
  })

  await expect(
    syncAssets({
      manifest: {
        files: [{ path: '../evil.bin', size: 1, hash: 'x', chunks: [] }],
      },
      opfs,
      storage,
    }),
  ).rejects.toThrow('Chemin de données incorrect')

  const reusedResult = await syncAssets({
    manifest: {
      files: [{ path: 'Data/a.bin', size: 4, hash: 'h1', chunks: [] }],
    },
    opfs,
    storage,
  })

  expect(reusedResult).toEqual({ downloaded: 0, reused: 1, files: 1 })

  const obsoleteStorage = makeMemoryStorage({
    'heroes-goonk.asset-index.v1': JSON.stringify({
      'Data/a.bin': { hash: 'h1', size: 4 },
      'Mods/old.json': { hash: 'old', size: 2 },
    }),
  })
  const cleaned = await syncAssets({
    manifest: {
      files: [{ path: 'Data/a.bin', size: 4, hash: 'h1', chunks: [] }],
    },
    opfs,
    storage: obsoleteStorage,
  })

  expect(cleaned.reused).toBe(1)
  expect(opfs.unlink).toHaveBeenCalledWith(ROOT, 'Mods/old.json')
})

it('downloads streamed, ranged fallback, empty and packed chunks with digest verification', async () => {
  vi.useFakeTimers()

  const opfs = {
    list: vi.fn(async () => ({})),
    write: vi.fn(async () => {}),
    flush: vi.fn(async () => {}),
  }
  const storage = {
    getItem: () => 'bad-json{',
    setItem: () => {
      throw new Error('quota')
    },
  }
  let ticks = 0

  const now = () => (ticks += 1000)

  const fullData = new Uint8Array([1, 2, 3, 4, 5, 6])
  const packData = new Uint8Array([10, 20, 30, 40])
  const fetcher = vi.fn<FetchAsset>(async (url: string) => {
    if (url === '/multi.bin') {
      return { ok: true, status: 200, arrayBuffer: async () => fullData.buffer }
    }

    if (url === '/pack.bin') {
      return makeStreamResponse([packData.slice(0, 2), packData.slice(2)])
    }

    return makeStreamResponse([new Uint8Array([9, 8])])
  })

  const digest = async (bytes: Uint8Array) => Array.from(bytes).join('-')

  const progressEvents: SyncProgress[] = []
  const result = await syncAssets({
    manifest: makeSampleManifest(),
    opfs,
    storage,
    fetcher,
    digest,
    now,
    concurrency: 2,
    onProgress: (event) => progressEvents.push(event),
  })

  expect(result).toEqual({ downloaded: 12, reused: 0, files: 5 })
  expect(required(progressEvents.at(-1), 'last progress').percent).toBe(100)
})

const invalidDownloadCases: [AssetChunk, FetchAsset, string][] = [
  [
    { url: '/err', offset: 0, size: 2, hash: 'x' },
    async () => ({ ok: false, status: 503 }),
    'Téléchargement impossible',
  ],
  [
    { url: '/over', offset: 0, size: 2, hash: 'x' },
    async () => ({
      ok: true,
      status: 200,
      arrayBuffer: async () => new Uint8Array([1, 2, 3]).buffer,
    }),
    'altérées',
  ],
  [
    { url: '/short', offset: 0, size: 4, hash: 'x' },
    async () => makeStreamResponse([new Uint8Array([1, 2])]),
    'incomplètes',
  ],
  [
    { url: '/hash', offset: 0, size: 2, hash: 'wrong' },
    async () => makeStreamResponse([new Uint8Array([1, 2])]),
    'altérées',
  ],
  [
    {
      url: '/bp',
      offset: 0,
      size: 2,
      packOffset: -1,
      packSize: 4,
      hash: 'x',
    },
    async () => ({ ok: true, status: 200, arrayBuffer: unexpectedBuffer }),
    'Archive de données incorrecte',
  ],
  [
    { url: '/ph', offset: 0, size: 2, packOffset: 0, packSize: 4, hash: 'x' },
    async () => ({ ok: false, status: 404 }),
    'Téléchargement impossible',
  ],
  [
    { url: '/ps', offset: 0, size: 2, packOffset: 0, packSize: 4, hash: 'x' },
    async () => ({
      ok: true,
      status: 200,
      arrayBuffer: async () => new Uint8Array([1, 2]).buffer,
    }),
    'incomplète',
  ],
  [
    { url: '/po', offset: 0, size: 2, packOffset: 0, packSize: 2, hash: 'x' },
    async () => makeStreamResponse([new Uint8Array([1, 2, 3])]),
    'Archive de données incorrecte',
  ],
]

it('rejects corrupted, truncated, HTTP-failed and invalid pack downloads', async () => {
  const opfs = {
    list: async () => ({}),
    write: async () => {},
    flush: async () => {},
  }

  for (const [chunk, fetcher, message] of invalidDownloadCases) {
    await expect(
      syncAssets({
        manifest: {
          files: [
            {
              path: 'Data/test.bin',
              size: chunk.size,
              hash: 'x',
              chunks: [chunk],
            },
          ],
        },
        opfs,
        storage: makeMemoryStorage(),
        fetcher,
      }),
    ).rejects.toThrow(message)
  }
})
