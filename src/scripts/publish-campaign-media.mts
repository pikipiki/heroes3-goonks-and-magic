import filesystem from 'node:fs'
import path from 'node:path'
import { checkCampaignMovies } from './era-bridge/campaigns/convert-movies.mjs'
import {
  mediaManifest,
  mediaRoot,
} from './era-bridge/campaigns/import-media.mjs'
import { sha256 } from './era-bridge/campaigns/importer.mjs'

const SCHEMA_VERSION = 1
const MEDIA_CONTRACT = 'source-campaign-media-v1'
const IMAGE_PATH = /^data\/(?:zvs\/cmp\.res\/)?[a-z0-9_]+\.bmp$/
const MEDIA_DIRECTORY = 'campaign-media'
const WEB_DIRECTORY = 'web'
const MANIFEST_ERROR = 'Invalid campaign media manifest'
const IMAGE_PATH_ERROR = 'Invalid campaign image path'
const IMAGE_INTEGRITY_ERROR = 'Changed original campaign image'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function imageRecords(manifest: unknown): readonly unknown[] {
  if (!isRecord(manifest)) {
    throw Error(MANIFEST_ERROR)
  }

  const { schemaVersion, contract, images } = manifest
  const hasContract =
    schemaVersion === SCHEMA_VERSION && contract === MEDIA_CONTRACT

  if (!hasContract || !Array.isArray(images)) {
    throw Error(MANIFEST_ERROR)
  }

  return images
}

function publishImage(distro: string, record: unknown): void {
  if (!isRecord(record)) {
    throw Error(IMAGE_PATH_ERROR)
  }

  const {
    path: inputPath,
    url: outputUrl,
    sha256: expectedDigest,
    size: expectedSize,
  } = record

  if (typeof inputPath !== 'string' || typeof outputUrl !== 'string') {
    throw Error(IMAGE_PATH_ERROR)
  }

  const expectedUrl = `${MEDIA_DIRECTORY}/${String(expectedDigest)}.bmp`

  if (!IMAGE_PATH.test(inputPath) || outputUrl !== expectedUrl) {
    throw Error(IMAGE_PATH_ERROR)
  }

  const bytes = filesystem.readFileSync(path.join(mediaRoot, inputPath))

  if (bytes.length !== expectedSize || sha256(bytes) !== expectedDigest) {
    throw Error(IMAGE_INTEGRITY_ERROR)
  }

  const target = path.join(distro, WEB_DIRECTORY, outputUrl)
  filesystem.mkdirSync(path.dirname(target), { recursive: true })
  filesystem.writeFileSync(target, bytes)
}

export function publishCampaignMedia(distro: string): void {
  const manifest: unknown = JSON.parse(
    filesystem.readFileSync(mediaManifest, 'utf8'),
  )
  const images = imageRecords(manifest)

  for (const record of images) {
    publishImage(distro, record)
  }

  for (const { browser } of checkCampaignMovies().movies) {
    const target = path.join(distro, WEB_DIRECTORY, browser.url)
    filesystem.mkdirSync(path.dirname(target), { recursive: true })
    filesystem.copyFileSync(path.join(mediaRoot, browser.path), target)
  }
}
