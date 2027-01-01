import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import {
  mediaManifest,
  mediaRoot,
  collectCampaignMedia,
  mediaCohortSha256,
} from '../scripts/era-bridge/campaigns/import-media.mjs'
import { checkCampaignMovies } from '../scripts/era-bridge/campaigns/convert-movies.mjs'
import { campaignMovieMedia } from '../web/campaign-movie-data.mjs'
import { publishCampaignMedia } from '../scripts/publish-campaign-media.mts'
import { campaignMedia } from '../web/campaign-media-data.mjs'
import { sha256 } from '../scripts/era-bridge/campaigns/importer.mjs'
import {
  buildNativeMetadata,
  metadataFile,
} from '../scripts/era-bridge/campaigns/build-native-metadata.mjs'
import { requireFixture } from './quality/node-fixture.mts'
import type { NodeFixtureJson } from './quality/node-fixture.types.mts'

declare const JSON: NodeFixtureJson

test('original artwork cohort and browser index retain all original image bytes', () => {
  const actual = collectCampaignMedia(
    mediaRoot + '/data/zvs/cmp.res',
    mediaRoot + '/data',
  )

  assert.deepEqual(actual.manifest, JSON.parse(fs.readFileSync(mediaManifest)))
  assert.equal(actual.manifest.source.cohortSha256, mediaCohortSha256)
  assert.deepEqual(
    campaignMedia,
    Object.fromEntries(
      actual.manifest.images.map(({ key, url, width, height }) => [
        key,
        { url, width, height },
      ]),
    ),
  )
  assert.equal(actual.manifest.images.length, 78)
  assert.equal(actual.manifest.movies.length, 4)

  const puzzle = actual.manifest.images.find(
    (i) => i.key === 'cmp.res/11_013.bmp',
  )

  if (puzzle === undefined) {
    throw new Error('Missing campaign puzzle')
  }

  assert.equal(puzzle.width, 640)
  assert.equal(puzzle.height, 360)
})
test('site artwork publishing preserves bytes and names assets by their digest', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'goonk-campaign-media-'))

  try {
    publishCampaignMedia(dir)

    for (const image of requireFixture(
      JSON.parse(fs.readFileSync(mediaManifest)),
      'campaignMedia',
    ).images) {
      const bytes = fs.readFileSync(path.join(dir, 'web', image.url))

      assert.equal(bytes.length, image.size)
      assert.equal(sha256(bytes), image.sha256)
    }
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})
test('campaign dependency repair metadata is regenerated from verified original H3C files', () => {
  const { config, inventory } = buildNativeMetadata()

  assert.deepEqual(JSON.parse(fs.readFileSync(metadataFile)), config)
  assert.deepEqual(
    JSON.parse(
      fs.readFileSync(
        'outputs/wog-priorities-0.4.147/campaign-runtime/original-metadata.json',
      ),
    ),
    inventory,
  )
  assert.deepEqual(
    config.rules.map((r) => r.id),
    ['zc1'],
  )
  assert.equal(inventory.originalCampaignsEnabled, true)
  assert.deepEqual(inventory.enabledOriginalCampaigns, [
    'zc1',
    'zc2',
    'zc3',
    'zc4',
  ])
  assert.equal(inventory.allOriginalCampaignsEnabled, true)
})
test('native media path lookup resolves only virtual assets and rejects traversal', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'goonk-media-paths-'))

  try {
    const binary = path.join(dir, 'test')

    execFileSync(process.env.CXX || 'c++', [
      '-std=c++17',
      '-Wall',
      '-Wextra',
      '-Werror',
      'tests/native/EraCampaignMedia.test.cpp',
      '-o',
      binary,
    ])
    execFileSync(binary)
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})

test('four original silent animations retain pinned dimensions, all native frames and browser hashes', () => {
  const manifest = checkCampaignMovies()

  assert.deepEqual(
    campaignMovieMedia,
    Object.fromEntries(
      manifest.movies.map((m) => [
        m.key,
        {
          url: m.browser.url,
          width: m.width,
          height: m.height,
          frames: m.frameCount,
          fps: 15,
        },
      ]),
    ),
  )
  assert.deepEqual(
    manifest.movies.map((m) => m.frameCount),
    [6, 21, 5, 8],
  )

  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'goonk-campaign-movies-'))

  try {
    publishCampaignMedia(dir)

    for (const m of manifest.movies) {
      assert.equal(
        sha256(fs.readFileSync(path.join(dir, 'web', m.browser.url))),
        m.browser.sha256,
      )
      assert(m.frames.every((f) => /^[a-f0-9]{64}$/.test(f.rgbaSha256)))
    }
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})
test(
  'decoded movie assets are indexed with their exact case and bytes',
  { skip: !fs.existsSync('.git') },
  () => {
    for (const movie of checkCampaignMovies().movies)
      for (const asset of [
        movie.nativeDefinition,
        ...movie.frames,
        movie.browser,
      ]) {
        const file = mediaRoot + '/' + asset.path
        const indexed = execFileSync('git', ['show', ':' + file])

        assert.equal(
          sha256(indexed),
          asset.sha256,
          'Generated movie asset must be indexed with exact casing: ' + file,
        )
      }
  },
)
