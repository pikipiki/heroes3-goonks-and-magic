import { afterEach, expect, it, vi } from 'vitest'
import { createTemporaryAssetReader } from '../../web/temporary-assets.mjs'

import type { XhrResponse } from './temporary-assets-read.dom.test.types.mts'

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

function stubXhr(responses: XhrResponse[]): void {
  let callIndex = 0

  vi.stubGlobal(
    'XMLHttpRequest',
    class MockXhr {
      declare responseHeaders: Record<string, string>
      declare status: number
      declare responseText: string

      open(this: Record<'url', string>, method: string, url: string): void {
        this.url = url
      }
      overrideMimeType(): void {}
      setRequestHeader(): void {}
      getResponseHeader(name: string): string | null {
        return this.responseHeaders?.[name] ?? null
      }
      send(): void {
        const next = responses[Math.min(callIndex, responses.length - 1)]

        if (next === undefined) {
          throw new Error('Missing XHR response')
        }

        callIndex += 1
        this.status = next.status
        this.responseText = next.responseText
        this.responseHeaders = next.headers || {}
      }
    },
  )
}

it('reads binary slices via XHR, shifts around BOM slices, falls back to 200 and rejects incomplete responses', () => {
  const archive = {
    path: 'Data/h3.lod',
    url: 'https://game.test/h3.lod',
    size: 10,
    chunks: [{ offset: 0, size: 10 }],
  }

  stubXhr([
    {
      status: 206,
      responseText: 'XY',
      headers: { 'Content-Range': 'bytes 4-7/10' },
    },
    {
      status: 206,
      responseText: 'PABCD',
      headers: { 'Content-Range': 'bytes 3-7/10' },
    },
  ])

  const reader = createTemporaryAssetReader({ maxBytes: 20, blockBytes: 4 })
  const out = new Uint8Array(4)

  expect(reader(archive, out, 0, 4, 4)).toBe(4)
  expect(String.fromCharCode(...out)).toBe('ABCD')

  stubXhr([
    {
      status: 206,
      responseText: 'Z',
      headers: { 'Content-Range': 'bytes 4-7/10' },
    },
    {
      status: 206,
      responseText: 'ZZ',
      headers: { 'Content-Range': 'bytes 3-7/10' },
    },
    { status: 200, responseText: '0123456789' },
  ])

  const fallbackReader = createTemporaryAssetReader({
    maxBytes: 20,
    blockBytes: 4,
  })

  expect(fallbackReader(archive, out, 0, 4, 4)).toBe(4)
  expect(String.fromCharCode(...out)).toBe('4567')

  stubXhr([{ status: 404, responseText: '' }])

  const failingReader = createTemporaryAssetReader({
    maxBytes: 20,
    blockBytes: 4,
  })

  expect(() => failingReader(archive, out, 0, 4, 0)).toThrow('indisponible')
})

it('caches blocks with LRU eviction, validates archive bounds and handles whole-file reads', () => {
  const onFetch = vi.fn()
  const raw = new Uint8Array([10, 11, 12, 13, 14, 15, 16, 17, 18, 19])
  const archive = {
    path: 'Data/test.lod',
    url: 'https://game.test/test.lod',
    size: 10,
    chunks: [{ offset: 0, size: 10 }],
  }
  const smallFile = {
    path: 'Data/info.json',
    url: 'https://game.test/info.json',
    size: 4,
    chunks: [{ offset: 0, size: 4, url: 'https://game.test/chunk.bin' }],
  }
  const read = vi.fn((url: string, size: number, start: number, end: number) =>
    url.includes('chunk') ? raw.subarray(0, 4) : raw.subarray(start, end),
  )
  const reader = createTemporaryAssetReader({
    read,
    maxBytes: 8,
    blockBytes: 4,
    onFetch,
  })
  const out = new Uint8Array(10)

  expect(reader(archive, out, 0, 4, 0)).toBe(4)
  expect(reader(archive, out, 0, 4, 0)).toBe(4)
  expect(reader(archive, out, 0, 4, 4)).toBe(4)
  expect(reader(archive, out, 0, 2, 8)).toBe(2)
  expect(reader(smallFile, out, 0, 4, 0)).toBe(4)
  expect(reader(smallFile, out, 0, 2, 1)).toBe(2)

  const shortReader = createTemporaryAssetReader({
    read: () => new Uint8Array(1),
    maxBytes: 12,
    blockBytes: 4,
  })

  expect(() => shortReader(archive, out, 0, 4, 0)).toThrow('incomplet')
  expect(() =>
    reader({ path: 'Data/bad.lod', size: 10, chunks: [] }, out, 0, 2, 0),
  ).toThrow('incomplète')
  expect(() =>
    reader(
      {
        path: 'Data/bad.lod',
        size: 10,
        chunks: [{ offset: 0, size: 10, packOffset: -1, packSize: 10 }],
      },
      out,
      0,
      2,
      0,
    ),
  ).toThrow('incomplète')

  const tinyBudget = createTemporaryAssetReader({
    read: () => new Uint8Array(6),
    maxBytes: 4,
    blockBytes: 2,
  })

  expect(
    tinyBudget(
      {
        path: 'Data/x.txt',
        url: 'https://g/x',
        size: 6,
        chunks: [{ offset: 0, size: 6 }],
      },
      new Uint8Array(6),
      0,
      6,
      0,
    ),
  ).toBe(6)
})

it('refuses an asset without any address', () => {
  const reader = createTemporaryAssetReader({ read: () => new Uint8Array(4) })
  const lost = {
    path: 'Data/lost.bin',
    size: 4,
    chunks: [{ offset: 0, size: 4 }],
  }

  expect(() => reader(lost, new Uint8Array(4), 0, 4, 0)).toThrow(
    'Archive du jeu incomplète.',
  )
})
