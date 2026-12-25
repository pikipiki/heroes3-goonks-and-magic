import crypto from 'node:crypto'
import nodeFs from 'node:fs'
import nodeOs from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, expect, it, vi } from 'vitest'
import {
  previewFocus,
  referenceScale,
} from '../../scripts/audit/creature-preview-focus.mjs'
import { silenceTestAudio } from '../../work/browser-tests/silent-audio.mjs'

const repoRoot = fileURLToPath(new URL('../..', import.meta.url))
const temporaryDirs = []
const originalArgv = process.argv
const originalEnvAudio = process.env.GOONK_TEST_AUDIO

function makeTempDir(prefix) {
  const dir = nodeFs.mkdtempSync(path.join(nodeOs.tmpdir(), prefix))

  temporaryDirs.push(dir)

  return dir
}

afterEach(() => {
  process.argv = originalArgv

  if (originalEnvAudio === undefined) delete process.env.GOONK_TEST_AUDIO
  else process.env.GOONK_TEST_AUDIO = originalEnvAudio

  delete globalThis.AudioNode
  delete globalThis.HTMLMediaElement
  vi.resetModules()
  vi.doUnmock('node:fs')
  vi.doUnmock('../../scripts/era-bridge/campaigns/import-media.mjs')
  vi.doUnmock('../../scripts/era-bridge/campaigns/convert-movies.mjs')
  vi.restoreAllMocks()

  while (temporaryDirs.length) {
    nodeFs.rmSync(temporaryDirs.pop(), { recursive: true, force: true })
  }
})

it('covers silenceTestAudio opt-out, idempotence, WebAudio gain muting and media muting', async () => {
  const addInitScript = vi.fn()
  const page = { addInitScript }

  process.env.GOONK_TEST_AUDIO = '1'
  await silenceTestAudio(page)

  expect(addInitScript).not.toHaveBeenCalled()

  delete process.env.GOONK_TEST_AUDIO
  await silenceTestAudio(page)
  await silenceTestAudio(page)

  expect(addInitScript).toHaveBeenCalledTimes(1)

  const initCallback = addInitScript.mock.calls[0][0]

  initCallback()

  const rawConnect = vi.fn(function connect(dest) {
    return dest
  })
  const rawPlay = vi.fn(() => 'playing')
  const gainNode = { gain: { value: 1 } }
  const audioCtx = {
    destination: { id: 'dest' },
    createGain: vi.fn(() => gainNode),
  }

  function FakeAudioNode() {}

  FakeAudioNode.prototype.connect = rawConnect

  function FakeMediaElement() {}

  FakeMediaElement.prototype.play = rawPlay
  globalThis.AudioNode = FakeAudioNode
  globalThis.HTMLMediaElement = FakeMediaElement

  initCallback()

  const sourceNode = { context: audioCtx }

  expect(
    FakeAudioNode.prototype.connect.call(sourceNode, audioCtx.destination),
  ).toBe(gainNode)
  expect(gainNode.gain.value).toBe(0)
  expect(
    FakeAudioNode.prototype.connect.call(sourceNode, audioCtx.destination),
  ).toBe(gainNode)
  expect(audioCtx.createGain).toHaveBeenCalledTimes(1)

  const otherTarget = { id: 'bus' }

  expect(FakeAudioNode.prototype.connect.call(sourceNode, otherTarget)).toBe(
    otherTarget,
  )

  const media = { muted: false }

  expect(FakeMediaElement.prototype.play.call(media)).toBe('playing')
  expect(media.muted).toBe(true)
})

async function campaignPublisherFixture() {
  const mediaDir = makeTempDir('goonk-media-src-')
  const distDir = makeTempDir('goonk-media-dist-')
  const imageBytes = Buffer.from('BM-fake-image')
  const movieBytes = Buffer.from('synthetic-movie')
  const imageDigest = crypto
    .createHash('sha256')
    .update(imageBytes)
    .digest('hex')
  const image = {
    path: 'data/zvs/cmp.res/hero_01.bmp',
    size: imageBytes.length,
    sha256: imageDigest,
    url: `campaign-media/${imageDigest}.bmp`,
  }
  const browser = {
    path: 'intro.png',
    url: 'campaign-media/intro.png',
  }
  const manifest = {
    schemaVersion: 1,
    contract: 'source-campaign-media-v1',
    images: [image],
  }
  const manifestFile = path.join(mediaDir, 'manifest.json')
  const checkCampaignMovies = vi.fn(() => ({ movies: [{ browser }] }))

  nodeFs.mkdirSync(path.join(mediaDir, path.dirname(image.path)), {
    recursive: true,
  })
  nodeFs.writeFileSync(path.join(mediaDir, image.path), imageBytes)
  nodeFs.writeFileSync(path.join(mediaDir, browser.path), movieBytes)
  vi.resetModules()
  vi.doMock('../../scripts/era-bridge/campaigns/import-media.mjs', () => ({
    mediaRoot: mediaDir,
    mediaManifest: manifestFile,
  }))
  vi.doMock('../../scripts/era-bridge/campaigns/convert-movies.mjs', () => ({
    checkCampaignMovies,
  }))

  const { publishCampaignMedia } =
    await import('../../scripts/publish-campaign-media.mjs')

  function publish(content) {
    nodeFs.writeFileSync(manifestFile, JSON.stringify(content))
    publishCampaignMedia(distDir)
  }

  function readPublished(relative) {
    return nodeFs.readFileSync(path.join(distDir, 'web', relative))
  }

  return {
    browser,
    checkCampaignMovies,
    distDir,
    image,
    imageBytes,
    manifest,
    movieBytes,
    publish,
    readPublished,
  }
}

it('publishes the exact campaign image and verified movie bytes', async () => {
  const fixture = await campaignPublisherFixture()

  fixture.publish(fixture.manifest)

  expect(fixture.readPublished(fixture.image.url)).toEqual(fixture.imageBytes)
  expect(fixture.readPublished(fixture.browser.url)).toEqual(fixture.movieBytes)
  expect(fixture.checkCampaignMovies).toHaveBeenCalledOnce()
})

it('rejects invalid campaign manifests and image paths before checking movies', async () => {
  const { checkCampaignMovies, distDir, image, manifest, publish } =
    await campaignPublisherFixture()
  const invalidManifests = [
    null,
    { ...manifest, schemaVersion: 2 },
    { ...manifest, contract: 'another-contract' },
    { ...manifest, images: {} },
  ]
  const invalidImages = [
    { ...image, path: null },
    { ...image, url: null },
    { ...image, path: '../escape.bmp' },
    { ...image, url: 'campaign-media/unexpected.bmp' },
  ]

  for (const invalid of invalidManifests) {
    const message = Array.isArray(invalid?.images)
      ? /Invalid campaign media manifest/u
      : /Invalid campaign media manifest|Cannot read properties of null|manifest.images is not iterable/u

    expect(() => publish(invalid)).toThrow(message)
  }

  for (const invalid of invalidImages) {
    expect(() => publish({ ...manifest, images: [invalid] })).toThrow(
      'Invalid campaign image path',
    )
  }

  expect(checkCampaignMovies).not.toHaveBeenCalled()
  expect(nodeFs.readdirSync(distDir)).toEqual([])
})

it('checks image size and digest and keeps valid images before a later rejection', async () => {
  const fixture = await campaignPublisherFixture()
  const { image, manifest } = fixture
  const otherDigest = '0'.repeat(image.sha256.length)
  const invalidImages = [
    { ...image, size: image.size + 1 },
    { ...image, sha256: otherDigest, url: `campaign-media/${otherDigest}.bmp` },
  ]

  for (const invalid of invalidImages) {
    expect(() => fixture.publish({ ...manifest, images: [invalid] })).toThrow(
      'Changed original campaign image',
    )
  }

  expect(nodeFs.readdirSync(fixture.distDir)).toEqual([])

  expect(() => fixture.publish({ ...manifest, images: [image, null] })).toThrow(
    /Invalid campaign image path|Cannot read properties of null/u,
  )
  expect(fixture.readPublished(image.url)).toEqual(fixture.imageBytes)
  expect(fixture.checkCampaignMovies).not.toHaveBeenCalled()
})

it('covers previewFocus, referenceScale and creature-preview-focus CLI validation', async () => {
  const result = previewFocus([
    {
      key: 'b',
      animation: 'cdef.def',
      nativeCrops: [
        [2, 2, 10, 10, 40, 60, 20, 30],
        [99, 0, 0, 0, 10, 10, 5, 5],
      ],
      frameHashes: { 2: ['h1'] },
    },
    {
      key: 'a',
      animation: 'adef.def',
      nativeCrops: [
        [0, 1, 5, 5, 20, 30, 10, 15],
        [0, 0, 4, 4, 20, 30, 10, 15],
      ],
    },
    {
      key: 'b2',
      animation: 'CDEF.DEF',
      nativeCrops: [[2, 0, 10, 10, 40, 60, 20, 30]],
    },
  ])

  expect(Object.keys(result)).toEqual(['ADEF.DEF', 'CDEF.DEF'])
  expect(result['CDEF.DEF'].centers[2][1]).toBeNull()
  expect(referenceScale(result['CDEF.DEF'])).toBeGreaterThan(0)
  expect(referenceScale(result['CDEF.DEF'], 200, 260)).toBeGreaterThan(0)

  expect(() => previewFocus([{ key: 'x', error: 'bad' }])).toThrow(
    /Missing measured/,
  )
  expect(() =>
    previewFocus([
      { key: 'x', animation: 'a', nativeCrops: [[2, 0, 0, 0, 0, 1, 0, 0]] },
    ]),
  ).toThrow(/Invalid crop/)
  expect(() =>
    previewFocus([
      { key: 'x', animation: 'a', nativeCrops: [[12, 0, 0, 0, 10, 10, 5, 5]] },
    ]),
  ).toThrow(/Missing reference pose/)
})

it('covers creature-preview-focus CLI validation and JSON output', async () => {
  const auditDir = makeTempDir('goonk-focus-cli-')
  const outputPath = path.join(auditDir, 'out.json')
  const scriptPath = path.resolve(
    repoRoot,
    'scripts/audit/creature-preview-focus.mjs',
  )
  const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {})

  const runCli = async (args) => {
    vi.resetModules()
    process.argv = [originalArgv[0], scriptPath, ...args]
    await import('../../scripts/audit/creature-preview-focus.mjs')
  }

  await expect(runCli([])).rejects.toThrow(/Usage:/)
  await expect(runCli([auditDir, outputPath])).rejects.toThrow(/offline audit/)

  nodeFs.writeFileSync(
    path.join(auditDir, 'catalog-0.json'),
    JSON.stringify({
      creatures: [{ key: 'pikeman', animation: 'cpkman.def', animated: true }],
    }),
  )
  nodeFs.writeFileSync(
    path.join(auditDir, 'part-0.json'),
    JSON.stringify({ complete: true, errors: [], issues: [], results: [] }),
  )

  await expect(runCli([auditDir, outputPath])).rejects.toThrow(
    /full animation catalog/,
  )

  nodeFs.writeFileSync(
    path.join(auditDir, 'part-0.json'),
    JSON.stringify({
      complete: true,
      errors: [],
      issues: [],
      results: [
        {
          key: 'pikeman',
          animation: 'cpkman.def',
          frames: 1,
          nativeCrops: [[2, 0, 1, 1, 20, 30, 10, 15]],
        },
      ],
    }),
  )
  await runCli([auditDir, outputPath])

  expect(logSpy).toHaveBeenCalled()
  expect(nodeFs.existsSync(outputPath)).toBe(true)

  nodeFs.writeFileSync(path.join(auditDir, 'catalog-0.json'), 'null')

  await expect(runCli([auditDir, outputPath])).rejects.toThrow(
    /full animation catalog/,
  )
})
