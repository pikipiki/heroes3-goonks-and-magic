import { opfsFlush, opfsList, opfsUnlink, opfsWrite } from '../opfs-worker.js'
import { syncAssets } from './asset-cache.mjs'
import type { ManifestFile } from './asset-transfer.mjs'
import { createTemporaryBoot } from './boot-screen.mjs'
import { downloadFetch } from './download-fetch.mjs'
import {
  hasStorageQuota,
  holdGameStorage,
  isStorageFailed,
  isStorageUnavailable,
  markStorageFailed,
  missingManifestBytes,
  removeGameData,
} from './game-storage.mjs'
import { createLoadingView } from './loading.mjs'
import {
  refreshOfflineRelease,
  watchOfflineRelease,
} from './offline-release.mjs'
import { required } from './required-value.mjs'
import { assertRuntimeManifest } from './runtime-manifest.mjs'

interface GameManifest {
  readonly files: readonly ManifestFile[]
}

class GameStorageUnavailable extends Error {}

const isRecord = (value: unknown): value is Readonly<Record<string, unknown>> =>
  typeof value === 'object' && value !== null

const reasonOf = (error: unknown): { name?: unknown; message?: unknown } =>
  isRecord(error) ? error : {}

const isManifestFile = (file: unknown): file is ManifestFile =>
  isRecord(file) &&
  typeof file.path === 'string' &&
  typeof file.size === 'number' &&
  typeof file.hash === 'string' &&
  (!file.chunks || (Array.isArray(file.chunks) && file.chunks.every(isRecord)))

const isGameManifest = (manifest: unknown): manifest is GameManifest =>
  isRecord(manifest) &&
  Array.isArray(manifest.files) &&
  manifest.files.every(isManifestFile)

function showStatus(text: string) {
  const line = document.querySelector('#status')
  if (line) line.textContent = text
}

const useGameStorage =
  <Request extends readonly unknown[], Answer>(
    operation: (...request: Request) => Promise<Answer>,
  ) =>
  async (...request: Request) => {
    try {
      return await operation(...request)
    } catch (error) {
      const reason = reasonOf(error)
      if (isStorageUnavailable(reason))
        throw new GameStorageUnavailable(String(reason.message ?? ''), {
          cause: error,
        })

      throw error
    }
  }

const locate = <Located extends { readonly url?: string | undefined }>(
  item: Located,
  base: URL,
): Located => (item.url ? { ...item, url: new URL(item.url, base).href } : item)

async function readManifest(): Promise<GameManifest> {
  const manifestURL = new URL('../asset-manifest.json', import.meta.url)
  const response = await fetch(manifestURL, { cache: 'no-store' })
  if (!response.ok) throw Error('Le catalogue des données est indisponible')

  const manifest: unknown = await response.json()
  assertRuntimeManifest(manifest, globalThis.VCMI_WASM_URL, location.href)
  if (!isGameManifest(manifest))
    throw Error('Le catalogue des données est invalide')

  const files = manifest.files.map((file) => {
    const located = locate(file, manifestURL)

    return file.chunks
      ? {
          ...located,
          chunks: file.chunks.map((chunk) => locate(chunk, manifestURL)),
        }
      : located
  })

  return { ...manifest, files }
}

interface TemporaryInstall {
  readonly temporary: true
}

const gameFiles = { list: opfsList, unlink: opfsUnlink, flush: opfsFlush }

function startTemporary(): TemporaryInstall {
  globalThis.goonkTemporaryBoot = createTemporaryBoot(
    required(document.querySelector('#status'), 'install status'),
  )

  return { temporary: true }
}

async function abandonStorage() {
  markStorageFailed(localStorage, sessionStorage)
  await removeGameData({ opfs: gameFiles, storage: localStorage }).catch(
    () => {},
  )

  return startTemporary()
}

async function hasRoomFor(neededBytes: number) {
  if (neededBytes <= 0) return true

  const estimate = await navigator.storage.estimate?.().catch(() => null)

  return hasStorageQuota(estimate, neededBytes)
}

async function prepare() {
  const manifest = await readManifest()
  globalThis.goonkAssetURLs = manifest.files
  if (
    isStorageFailed(localStorage, sessionStorage) ||
    !navigator.storage?.getDirectory
  )
    return startTemporary()

  await navigator.storage.persist?.().catch(() => {})
  if (!(await hasRoomFor(missingManifestBytes(manifest, localStorage))))
    return abandonStorage()

  const onProgress = createLoadingView(
    required(document.querySelector('#status'), 'installation status'),
  )
  try {
    const result = await syncAssets({
      manifest,
      opfs: {
        list: useGameStorage(opfsList),
        write: useGameStorage(opfsWrite),
        flush: useGameStorage(opfsFlush),
        unlink: useGameStorage(opfsUnlink),
      },
      storage: localStorage,
      fetcher: downloadFetch,
      onProgress,
    })
    globalThis.goonkCacheStats = result

    return result
  } catch (error) {
    if (
      !(error instanceof GameStorageUnavailable) &&
      !isStorageUnavailable(reasonOf(error))
    )
      throw error

    return abandonStorage()
  }
}

function announceRelease() {
  const app = document.querySelector<HTMLElement>('#mobile-app')
  if (!app || app.dataset.mode === 'menu') {
    refreshOfflineRelease(showStatus).catch(() => {})

    return
  }

  window.dispatchEvent(
    new CustomEvent('goonk-notice', {
      detail: 'Mise à jour prête — recharge la page pour l’appliquer.',
    }),
  )
}

async function installGame() {
  if (await refreshOfflineRelease(showStatus))
    return new Promise<never>(() => {})

  void watchOfflineRelease(announceRelease)
  await holdGameStorage()

  return navigator.locks
    ? navigator.locks.request('heroes-goonk-install', prepare)
    : prepare()
}

globalThis.goonkAssetsReady = installGame().catch((error: unknown) => {
  showStatus(
    `${String(reasonOf(error).message)} — Recharge la page pour réessayer.`,
  )
  throw error
})
void globalThis.goonkAssetsReady.catch(() => {})
