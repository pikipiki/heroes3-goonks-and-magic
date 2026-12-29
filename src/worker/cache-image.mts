import { offlineImageMime } from '../browser/offline-image-mime.mts'
import { cacheKey } from './cache-key.mts'

import type { CacheContext, OfflineImage } from './site.types.mts'

const ASSET_MANIFEST = 'asset-manifest.json'
const FILESYSTEM_ROOT = ['home', 'web_user', '.local', 'share', 'vcmi']

function isOfflineImage(entry: unknown): entry is OfflineImage {
  if (!entry || typeof entry !== 'object') {
    return false
  }

  const pathname = 'path' in entry ? entry.path : undefined
  const hasPath = typeof pathname === 'string'
  const hasSize = 'size' in entry && typeof entry.size === 'number'
  const address = 'url' in entry ? entry.url : undefined
  const hasUrl = typeof address === 'string' && address.length > 0
  const hasImageDetails = hasSize && hasUrl
  if (!hasPath || !hasImageDetails) {
    return false
  }

  return (
    pathname.startsWith('Mods/') && offlineImageMime(pathname) !== undefined
  )
}

async function loadImages(
  context: CacheContext,
  digest: string,
): Promise<Map<string, OfflineImage>> {
  const entryKey = cacheKey(context.fileUrl, ASSET_MANIFEST, digest)
  const response = await caches.match(entryKey, { cacheName: context.name })
  const catalogue: unknown = await response?.json()
  const hasCatalogue = catalogue && typeof catalogue === 'object'
  if (!hasCatalogue || !('files' in catalogue)) {
    return new Map()
  }

  const files: unknown = catalogue.files
  if (!Array.isArray(files)) {
    return new Map()
  }

  const images = new Map<string, OfflineImage>()
  for (const entry of files) {
    if (isOfflineImage(entry)) {
      const address = context.fileUrl(entry.url)
      images.set(address.pathname, entry)
    }
  }

  return images
}

function doesNotNameFile(part: string): boolean {
  return part === '' || part === '.' || part === '..'
}

async function restoreImage(
  entry: OfflineImage,
): Promise<Response | undefined> {
  const parts = entry.path.split('/')
  if (parts.some(doesNotNameFile)) {
    return
  }

  const name = parts.pop()
  const mime = name ? offlineImageMime(name) : undefined
  if (!name || !mime) {
    return
  }

  let directory = await navigator.storage.getDirectory()
  for (const part of [...FILESYSTEM_ROOT, ...parts]) {
    directory = await directory.getDirectoryHandle(part)
  }

  const handle = await directory.getFileHandle(name)
  const image = await handle.getFile()
  if (image.size !== entry.size) {
    return
  }

  return new Response(image, { headers: { 'Content-Type': mime } })
}

export function createInstalledImageReader(
  context: CacheContext,
): (file: string) => Promise<Response | undefined> {
  let installedImages: Promise<Map<string, OfflineImage>> | undefined

  async function readInstalledImage(
    file: string,
  ): Promise<Response | undefined> {
    const digest = context.files.get(ASSET_MANIFEST)
    if (!navigator.storage?.getDirectory || digest === undefined) {
      return
    }

    installedImages ??= loadImages(context, digest)
    const images = await installedImages
    const address = context.fileUrl(file)
    const entry = images.get(address.pathname)
    if (entry) {
      return restoreImage(entry)
    }
  }

  return readInstalledImage
}
