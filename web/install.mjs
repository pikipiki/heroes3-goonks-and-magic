import { opfsFlush, opfsList, opfsUnlink, opfsWrite } from '../opfs-worker.js'
import { syncAssets } from './asset-cache.mjs'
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
class GameStorageUnavailable extends Error {}
const isRecord = (value) => typeof value === 'object' && value !== null
const reasonOf = (error) => (isRecord(error) ? error : {})
const isManifestFile = (file) =>
  isRecord(file) &&
  typeof file.path === 'string' &&
  typeof file.size === 'number' &&
  typeof file.hash === 'string' &&
  (!file.chunks || (Array.isArray(file.chunks) && file.chunks.every(isRecord)))
const isGameManifest = (manifest) =>
  isRecord(manifest) &&
  Array.isArray(manifest.files) &&
  manifest.files.every(isManifestFile)
function showStatus(text) {
  const line = document.querySelector('#status')
  if (line) line.textContent = text
}
const useGameStorage =
  (operation) =>
  async (...request) => {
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
const locate = (item, base) =>
  item.url ? { ...item, url: new URL(item.url, base).href } : item
async function readManifest() {
  const manifestURL = new URL('../asset-manifest.json', import.meta.url)
  const response = await fetch(manifestURL, { cache: 'no-store' })
  if (!response.ok) throw Error('Le catalogue des données est indisponible')
  const manifest = await response.json()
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
const gameFiles = { list: opfsList, unlink: opfsUnlink, flush: opfsFlush }
function startTemporary() {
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
async function hasRoomFor(neededBytes) {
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
  const app = document.querySelector('#mobile-app')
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
  if (await refreshOfflineRelease(showStatus)) return new Promise(() => {})
  void watchOfflineRelease(announceRelease)
  await holdGameStorage()
  return navigator.locks
    ? navigator.locks.request('heroes-goonk-install', prepare)
    : prepare()
}
globalThis.goonkAssetsReady = installGame().catch((error) => {
  showStatus(
    `${String(reasonOf(error).message)} — Recharge la page pour réessayer.`,
  )
  throw error
})
void globalThis.goonkAssetsReady.catch(() => {})
