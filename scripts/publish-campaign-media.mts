import fs from 'node:fs'
import path from 'node:path'
import { sha256 } from './era-bridge/campaigns/importer.mjs'
import {
  mediaRoot,
  mediaManifest,
} from './era-bridge/campaigns/import-media.mjs'
import { checkCampaignMovies } from './era-bridge/campaigns/convert-movies.mjs'
import type { JsonDocument } from './json-document.types.mts'
declare const JSON: { parse(input: string): JsonDocument }

export function publishCampaignMedia(dist: string): void {
  const manifest = JSON.parse(fs.readFileSync(mediaManifest, 'utf8'))
  if (typeof manifest !== 'object' || manifest === null) {
    throw new Error('Invalid campaign media manifest')
  }

  if (!('schemaVersion' in manifest) || !('contract' in manifest)) {
    throw new Error('Invalid campaign media manifest')
  }

  if (
    manifest.schemaVersion !== 1 ||
    manifest.contract !== 'source-campaign-media-v1'
  )
    throw Error('Invalid campaign media manifest')

  if (!('images' in manifest) || !(manifest.images instanceof Array)) {
    throw new Error('Invalid campaign media manifest')
  }

  for (const record of manifest.images) {
    if (typeof record !== 'object' || record === null) {
      throw new Error('Invalid campaign image path')
    }

    if (!('path' in record) || typeof record.path !== 'string') {
      throw new Error('Invalid campaign image path')
    }

    if (!('url' in record) || !('sha256' in record)) {
      throw new Error('Invalid campaign image path')
    }

    if (typeof record.sha256 !== 'string') {
      throw new Error('Invalid campaign image path')
    }

    if (
      !/^data\/(?:zvs\/cmp\.res\/)?[a-z0-9_]+\.bmp$/.test(record.path) ||
      record.url !== 'campaign-media/' + record.sha256 + '.bmp'
    )
      throw Error('Invalid campaign image path')

    if (!('size' in record)) {
      throw new Error('Changed original campaign image')
    }

    const bytes = fs.readFileSync(path.join(mediaRoot, record.path))
    if (bytes.length !== record.size || sha256(bytes) !== record.sha256)
      throw Error('Changed original campaign image')

    const target = path.join(dist, 'web', record.url)
    fs.mkdirSync(path.dirname(target), { recursive: true })
    fs.writeFileSync(target, bytes)
  }

  for (const movie of checkCampaignMovies().movies) {
    const target = path.join(dist, 'web', movie.browser.url)
    fs.mkdirSync(path.dirname(target), { recursive: true })
    fs.copyFileSync(path.join(mediaRoot, movie.browser.path), target)
  }
}
