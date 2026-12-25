import { it, expect, vi, afterEach } from 'vitest'
import {
  GAME_NAME,
  ASSET_INDEX,
  isMobileDevice,
  defaultReserveBytes,
  isStorageFailed,
  markStorageFailed,
  clearStorageFailed,
  isStorageUnavailable,
  missingManifestBytes,
  hasStorageQuota,
  formatStorage,
  formatStorageFiles,
  isGameData,
  storageSummary,
  removeGameData,
  offlineShellCaches,
  removeOfflineShell,
  holdGameStorage,
  withStorageMaintenance,
  storageGuide,
  storageHelp,
} from '../../web/game-storage.mjs'
import { ROOT } from '../../web/asset-cache.mjs'
import { localeSession } from '../../web/locale-state.mjs'

const defaultLanguage = localeSession.language

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  localeSession.language = defaultLanguage
  localStorage.clear()
  sessionStorage.clear()
})

it('checks device detection, failure flags, quota and storage formatting helpers', () => {
  expect(GAME_NAME).toBe('HEROES GOONK')
  expect(isMobileDevice({ userAgent: 'Mozilla iPhone' })).toBe(true)
  expect(
    isMobileDevice({ userAgent: '', userAgentData: { mobile: true } }),
  ).toBe(true)
  expect(isMobileDevice({ userAgent: 'Desktop' })).toBe(false)
  expect(isMobileDevice(undefined)).toBe(false)
  expect(defaultReserveBytes({ userAgent: 'Android' })).toBe(256 * 1024 * 1024)
  expect(defaultReserveBytes({ userAgent: 'Mac' })).toBe(128 * 1024 * 1024)

  const throwing = {
    getItem: () => {
      throw new Error('err')
    },
    setItem: () => {
      throw new Error('err')
    },
    removeItem: () => {
      throw new Error('err')
    },
  }

  expect(isStorageFailed()).toBe(false)

  markStorageFailed()

  expect(isStorageFailed()).toBe(true)

  localStorage.clear()

  expect(isStorageFailed()).toBe(true)

  clearStorageFailed()

  expect(isStorageFailed()).toBe(false)
  expect(isStorageFailed(throwing, throwing)).toBe(false)

  markStorageFailed(throwing, throwing)
  clearStorageFailed(throwing, throwing)

  expect(isStorageUnavailable(new Error('Quota exceeded'))).toBe(true)
  expect(isStorageUnavailable(null)).toBe(false)

  expect(
    missingManifestBytes(
      {
        files: [
          { path: 'Data/a', hash: 'h1', size: 10 },
          { path: 'Data/b', hash: 'h2' },
        ],
      },
      { getItem: () => JSON.stringify({ 'Data/a': { hash: 'h1', size: 10 } }) },
    ),
  ).toBe(0)
  expect(missingManifestBytes(null, throwing)).toBe(0)
  expect(
    missingManifestBytes(
      { files: [{ path: 'Data/a', hash: 'h2', size: 50 }] },
      { getItem: () => '{}' },
    ),
  ).toBe(50)

  expect(hasStorageQuota(null, 0)).toBe(true)
  expect(hasStorageQuota({}, 10)).toBe(false)
  expect(hasStorageQuota({ quota: 500, usage: 100 }, 100, 100)).toBe(true)
  expect(hasStorageQuota({ quota: 200 }, 100, 150)).toBe(false)

  localeSession.language = 'fr'

  expect(formatStorage(NaN)).toBe('Indisponible')
  expect(formatStorage(NaN, 'en')).toBe('Unavailable')
  expect(formatStorage(2048, 'fr')).toContain('Ko')
  expect(formatStorage(2048, 'en')).toContain('KB')
  expect(formatStorage(2 * 1048576, 'fr')).toContain('Mo')
  expect(formatStorage(2 * 1048576, 'en')).toContain('MB')
  expect(formatStorageFiles(1, 'fr')).toContain('fichier')
  expect(formatStorageFiles(2, 'fr')).toContain('fichiers')
  expect(formatStorageFiles(1, 'en')).toContain('file')
  expect(formatStorageFiles(2, 'en')).toContain('files')
  expect(storageGuide('example.com<&>')).toContain('&lt;&amp;&gt;')
  expect(storageHelp()).toContain('Safari')
})

it('summarizes, removes game data and cleans offline shell caches', async () => {
  expect(isGameData(`${ROOT}/Data/a.lod`)).toBe(true)
  expect(isGameData('Data/a.lod')).toBe(true)
  expect(isGameData('Data/../bad')).toBe(false)

  const summary = storageSummary({
    [`${ROOT}/dir`]: { isDir: true },
    [`${ROOT}/Data/a.lod`]: { length: 100 },
    [`${ROOT}/Saves/s1.vgm1`]: { length: 50 },
    'other/x.bin': { length: 20 },
    'other/empty.bin': {},
  })

  expect(summary).toEqual({
    gameBytes: 100,
    saveBytes: 50,
    otherBytes: 20,
    gameFiles: 1,
    saveFiles: 1,
  })

  const unlinked = []
  const opfs = {
    list: async () => ({
      [`${ROOT}/Data/a.lod`]: { length: 100 },
      [`${ROOT}/Data/b.lod`]: {},
      [`${ROOT}/Saves/s1.vgm1`]: { length: 50 },
    }),
    unlink: async (root, rel) => unlinked.push(rel),
    flush: vi.fn(async () => {}),
  }
  const storage = { removeItem: vi.fn() }
  const removed = await removeGameData({ opfs, storage })

  expect(removed).toEqual({ removedBytes: 100, count: 2 })
  expect(unlinked).toEqual(['Data/a.lod', 'Data/b.lod'])
  expect(storage.removeItem).toHaveBeenCalledWith(ASSET_INDEX)

  const deleted = []
  const cacheStorage = {
    keys: async () => ['heroes-goonk-shell:/app/:v1', 'other'],
    delete: async (name) => deleted.push(name),
  }
  const unregistered = vi.fn(async () => true)
  const scope = new URL('https://example.test/app/')

  expect(await offlineShellCaches({ cacheStorage, scope })).toEqual([
    'heroes-goonk-shell:/app/:v1',
  ])
  expect(await offlineShellCaches({ cacheStorage: null, scope })).toEqual([])
  expect(
    await removeOfflineShell({
      cacheStorage,
      serviceWorker: {
        getRegistration: async () => ({
          scope: scope.href,
          unregister: unregistered,
        }),
      },
      scope,
    }),
  ).toBe(1)
  expect(unregistered).toHaveBeenCalledTimes(1)
  expect(deleted).toEqual(['heroes-goonk-shell:/app/:v1'])

  await removeOfflineShell({
    cacheStorage: { keys: async () => [], delete: vi.fn() },
    serviceWorker: {
      getRegistration: async () => ({ scope: 'https://other/' }),
    },
    scope,
  })
})

it('acquires shared storage locks, handles BFCache reload and maintenance locks', async () => {
  expect(await holdGameStorage({ locks: null })).toBe(false)

  let releasePending = null
  const locks = {
    request: vi.fn((name, opts, callback) => {
      if (opts.mode === 'exclusive') {
        return Promise.resolve(callback(opts.available === false ? null : {}))
      }

      return callback({}).then(() => {
        releasePending = true
      })
    }),
  }
  const listeners = {}
  const reload = vi.fn()
  let stored = '{"a":1}'
  const target = {
    localStorage: {
      getItem: () => {
        if (stored === 'THROW') throw new Error('blocked')

        return stored
      },
    },
    location: { reload },
    addEventListener: (name, callback) => {
      listeners[name] = callback
    },
  }

  expect(await holdGameStorage({ locks, target })).toBe(true)

  listeners.pagehide()
  listeners.pagehide()
  stored = '{"a":2}'
  listeners.pageshow({ persisted: false })
  listeners.pageshow({ persisted: true })
  await Promise.resolve()

  expect(reload).toHaveBeenCalledTimes(1)
  expect(releasePending).toBe(true)

  stored = 'THROW'
  listeners.pagehide()
  listeners.pageshow({ persisted: true })
  await Promise.resolve()

  const failingLocks = { request: () => Promise.reject(new Error('denied')) }

  expect(await holdGameStorage({ locks: failingLocks, target })).toBe(false)

  await expect(withStorageMaintenance(null, vi.fn())).rejects.toThrow(
    'pas disponible',
  )
  await expect(
    withStorageMaintenance(
      { request: (name, opts, callback) => callback(null) },
      vi.fn(),
    ),
  ).rejects.toThrow('autres onglets')
  expect(
    await withStorageMaintenance(
      { request: (name, opts, callback) => callback({}) },
      async () => 'done',
    ),
  ).toBe('done')
})

it('counts every file when the installed index cannot be read', () => {
  const manifest = { files: [{ path: 'Data/a', size: 7 }] }

  const indexed = (index) => ({ getItem: () => index })

  const blocked = {
    getItem: () => {
      throw new Error('blocked')
    },
  }

  expect(missingManifestBytes(manifest, blocked)).toBe(7)
  expect(missingManifestBytes(manifest, indexed('5'))).toBe(7)
  expect(missingManifestBytes({ files: [] }, indexed('null'))).toBe(0)
  expect(() => missingManifestBytes(manifest, indexed('null'))).toThrow(
    TypeError,
  )
})
