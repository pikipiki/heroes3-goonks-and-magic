import { afterEach, expect, it, vi } from 'vitest'
import { ROOT, syncAssets } from '../../web/asset-cache.mjs'

afterEach(() => {
  vi.useRealTimers()
})

const memoryStorage = () => {
  const values = new Map<string, string>()

  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
  }
}

const digest = async (bytes: Uint8Array) => Array.from(bytes).join('-')

const okResponse = (bytes: number[]) => ({
  ok: true,
  status: 206,
  arrayBuffer: async () => Uint8Array.from(bytes).buffer,
})

const memoryDisk = (
  write: (root: string, path: string) => Promise<void> = async () => {},
) => ({
  list: vi.fn(async () => ({})),
  write: vi.fn(write),
  flush: vi.fn(async () => {}),
})

it('checkpoints every 64 empty files with a single worker', async () => {
  const files = Array.from({ length: 64 }, (_entry, index) => ({
    path: `Data/empty-${index}.bin`,
    size: 0,
    hash: 'empty',
    chunks: [],
  }))
  const opfs = memoryDisk()
  const progress: number[] = []
  const result = await syncAssets({
    manifest: { files },
    opfs,
    storage: memoryStorage(),
    concurrency: 0,
    onProgress: (event) => progress.push(event.percent),
  })

  expect(result).toEqual({ downloaded: 0, reused: 0, files: 64 })
  expect(opfs.write).toHaveBeenCalledTimes(64)
  expect(opfs.flush).toHaveBeenCalledTimes(3)
  expect(progress).toContain(0)
  expect(progress.at(-1)).toBe(100)
})

it('stops other downloads after a failed write', async () => {
  const opfs = memoryDisk(async (root, path) => {
    if (path === 'Data/broken.bin') throw new Error('disk full')
  })
  const fetcher = vi.fn(async (url: string) =>
    okResponse(url === '/two-b' ? [3, 4] : [1, 2]),
  )
  const manifest = {
    files: [
      {
        path: 'Data/broken.bin',
        size: 2,
        hash: 'b',
        chunks: [{ url: '/broken', offset: 0, size: 2, hash: '1-2' }],
      },
      {
        path: 'Data/two.bin',
        size: 4,
        hash: 't',
        chunks: [
          { url: '/two-a', offset: 0, size: 2, hash: '1-2' },
          { url: '/two-b', offset: 2, size: 2, hash: '3-4' },
        ],
      },
    ],
  }

  await expect(
    syncAssets({
      manifest,
      opfs,
      storage: memoryStorage(),
      fetcher,
      digest,
      concurrency: 2,
    }),
  ).rejects.toThrow('disk full')
  expect(fetcher).not.toHaveBeenCalledWith('/two-b', expect.anything())
  expect(opfs.write).not.toHaveBeenCalledWith(
    ROOT,
    'Data/two.bin',
    2,
    expect.anything(),
    4,
  )
})

it('reports progress on its own while a download waits', async () => {
  vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] })

  let release: ((response: ReturnType<typeof okResponse>) => void) | undefined
  const waiting = new Promise<ReturnType<typeof okResponse>>((resolve) => {
    release = resolve
  })
  const progress = vi.fn()
  const sync = syncAssets({
    manifest: {
      files: [
        {
          path: 'Data/slow.bin',
          size: 2,
          hash: 's',
          chunks: [{ url: '/slow', offset: 0, size: 2, hash: '5-6' }],
        },
      ],
    },
    opfs: memoryDisk(),
    storage: memoryStorage(),
    fetcher: () => waiting,
    digest,
    onProgress: progress,
  })

  await vi.waitFor(() => expect(progress).toHaveBeenCalled())

  const before = progress.mock.calls.length

  vi.advanceTimersByTime(250)

  expect(progress.mock.calls.length).toBe(before + 1)

  if (release === undefined) {
    throw new Error('Missing download resolver')
  }

  release(okResponse([5, 6]))

  await expect(sync).resolves.toMatchObject({ downloaded: 2 })
})

const plainFile = (name: string, extra: { url?: string | undefined } = {}) => ({
  path: `Data/${name}.bin`,
  url: `/${name}`,
  size: 2,
  hash: name,
  chunks: [{ offset: 0, size: 2, hash: '1-2' }],
  ...extra,
})

it('installs everything again after an unreadable index', async () => {
  const storage = memoryStorage()

  storage.setItem('heroes-goonk.asset-index.v1', '3')

  const result = await syncAssets({
    manifest: { files: [plainFile('one')] },
    opfs: memoryDisk(),
    storage,
    fetcher: async () => okResponse([1, 2]),
    digest,
  })

  expect(result).toEqual({ downloaded: 2, reused: 0, files: 1 })
})

it('names a file that has no address', async () => {
  await expect(
    syncAssets({
      manifest: { files: [plainFile('lost', { url: undefined })] },
      opfs: memoryDisk(),
      storage: memoryStorage(),
      fetcher: async () => okResponse([1, 2]),
      digest,
    }),
  ).rejects.toThrow('Téléchargement impossible : Data/lost.bin')
})

it('keeps the first failure when several downloads fail', async () => {
  const files = ['one', 'two', 'three'].map((name) => plainFile(name))
  const fetcher = vi.fn(
    async (url: string): Promise<{ ok: false; status: number }> => ({
      ok: false,
      status: url.length,
    }),
  )

  await expect(
    syncAssets({
      manifest: { files },
      opfs: memoryDisk(),
      storage: memoryStorage(),
      fetcher,
      digest,
      concurrency: 2,
    }),
  ).rejects.toThrow('Téléchargement impossible : Data/one.bin (4)')
  expect(fetcher).toHaveBeenCalledTimes(2)
})
