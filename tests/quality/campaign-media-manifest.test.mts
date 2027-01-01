import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, expect, it, vi } from 'vitest'

const HEADER = { schemaVersion: 1, contract: 'source-campaign-media-v1' }
const IMAGE = { path: 'data/test.bmp', url: 'campaign-media/test.bmp' }
const INVALID_IMAGES = [
  null,
  false,
  {},
  { path: 0 },
  { path: IMAGE.path },
  IMAGE,
  { ...IMAGE, sha256: false },
  { ...IMAGE, sha256: 'wrong' },
  { ...IMAGE, sha256: 'test' },
  { ...IMAGE, sha256: 'test', size: 0 },
]

afterEach(() => {
  vi.doUnmock('../../scripts/era-bridge/campaigns/import-media.mjs')
  vi.resetModules()
})

it.each([
  null,
  false,
  {},
  { schemaVersion: 1 },
  { ...HEADER, contract: 'unknown' },
  HEADER,
  { ...HEADER, images: {} },
  ...INVALID_IMAGES.map((image) => ({ ...HEADER, images: [image] })),
])('rejects invalid campaign media manifest %#', async (manifest) => {
  const mediaRoot = mkdtempSync(join(tmpdir(), 'campaign-manifest-'))
  const mediaManifest = join(mediaRoot, 'manifest.json')

  try {
    mkdirSync(join(mediaRoot, 'data'))
    writeFileSync(join(mediaRoot, IMAGE.path), '')
    writeFileSync(mediaManifest, JSON.stringify(manifest))
    vi.doMock('../../scripts/era-bridge/campaigns/import-media.mjs', () => ({
      mediaRoot,
      mediaManifest,
    }))

    const { publishCampaignMedia } =
      await import('../../scripts/publish-campaign-media.mts')

    expect(() => publishCampaignMedia(mediaRoot)).toThrow()
  } finally {
    rmSync(mediaRoot, { recursive: true, force: true })
  }
})
