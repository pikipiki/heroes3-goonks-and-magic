import { opfsFlush, opfsList, opfsUnlink } from '../opfs-worker.js'
import { ROOT } from './asset-cache.mjs'
import { createStateStore } from './engine/state-store.mjs'
import {
  clearStorageFailed,
  isStorageFailed,
  offlineShellCaches,
  removeGameData,
  removeOfflineShell,
  storageSummary,
  withStorageMaintenance,
} from './game-storage.mjs'
import { translate } from './i18n.mjs'
const FIRST_VIEW = {
  measure: null,
  step: 'waiting',
  canClear: false,
  cancelled: false,
  notice: { kind: 'none' },
}
function reasonOf(error) {
  return translate(error instanceof Error ? error.message : String(error))
}
async function hasDownloads({ gameFiles }, hasFailed) {
  return gameFiles > 0 || (await offlineShellCaches()).length > 0 || hasFailed
}
export function createStorageCleanup() {
  const state = createStateStore(FIRST_VIEW)
  function change(changes) {
    state.publish({ ...state.read(), ...changes })
  }
  function showProgress({ count, total }) {
    change({ notice: { kind: 'progress', count, total } })
  }
  async function removeDownloads() {
    const { removedBytes } = await removeGameData({
      opfs: { list: opfsList, unlink: opfsUnlink, flush: opfsFlush },
      storage: localStorage,
      onProgress: showProgress,
    })
    await removeOfflineShell()
    clearStorageFailed(localStorage, sessionStorage)
    return removedBytes
  }
  async function refresh() {
    try {
      const measure = storageSummary(await opfsList(ROOT))
      change({ measure })
      const hasFailed = isStorageFailed(localStorage, sessionStorage)
      const canClear =
        (await hasDownloads(measure, hasFailed)) && Boolean(navigator.locks)
      const { notice } = state.read()
      change({
        canClear,
        notice:
          hasFailed && notice.kind === 'none' ? { kind: 'temporary' } : notice,
      })
    } catch {
      change({ canClear: false, notice: { kind: 'unavailable' } })
    }
  }
  async function clearFiles() {
    if (state.read().step !== 'confirming') {
      return
    }
    change({ step: 'clearing', notice: { kind: 'clearing' } })
    try {
      const bytes = await withStorageMaintenance(
        navigator.locks,
        removeDownloads,
      )
      change({
        step: 'waiting',
        canClear: false,
        notice: { kind: 'cleared', bytes },
      })
    } catch (error) {
      change({
        step: 'confirming',
        notice: { kind: 'refused', reason: reasonOf(error) },
      })
    }
    await refresh()
  }
  function clear() {
    void clearFiles()
  }
  function requestClear() {
    change({ step: 'confirming', cancelled: false })
  }
  function cancel() {
    change({ step: 'waiting', cancelled: true })
  }
  return { state, actions: { requestClear, cancel, clear }, refresh }
}
