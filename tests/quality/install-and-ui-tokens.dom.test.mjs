import { screen } from 'storybook/test'
import { it, expect, vi, afterEach } from 'vitest'
import {
  heroesStone,
  heroesControlFinish,
  heroesTypography,
  heroesSliderStyles,
} from '../../src/styles/control-finish.mts'
import { gameComponentRegistry } from '../../src/utils/game-component-registry.mts'
import { installScreenComponents } from '../../web/ui/components.mjs'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  installScreenComponents().dispose()
  document.body.innerHTML = ''
  localStorage.clear()
  sessionStorage.clear()
  delete window.goonkAssetsReady
  delete window.goonkAssetURLs
  delete window.goonkTemporaryBoot
  delete window.goonkCacheStats
  delete window.VCMI_WASM_URL
})

it('exports consistent Heroes UI control finish, typography tokens and component registry', () => {
  expect(heroesStone).toContain('stone.png')
  expect(heroesControlFinish.border).toBe('1px solid #edca84')
  expect(heroesTypography.button.fontWeight).toBe(400)
  expect(heroesSliderStyles.thumb.width).toBe(26)
  expect(Object.keys(gameComponentRegistry).length).toBeGreaterThan(20)

  for (const [exportName, filePath] of Object.values(gameComponentRegistry)) {
    expect(exportName.length).toBeGreaterThan(2)
    expect(filePath).toMatch(/^src\/components\/game\//)
  }
})

const game = () => screen.getByRole('region')

const statusLine = () => screen.queryByRole('status')

async function runInstallScenario(overrides = {}) {
  document.body.innerHTML =
    '<div id="status" role="status"></div><div id="mobile-app" role="region" data-mode="menu"></div>'
  vi.resetModules()

  const syncMock =
    overrides.syncAssets ||
    vi.fn(async () => ({ downloaded: 10, reused: 0, files: 1 }))
  const watchCallbacks = []
  const refreshMock =
    overrides.refreshOfflineRelease || vi.fn(async () => false)

  vi.doMock('../../work/vcmi-wasm/lib/html5/opfs-worker.js', () => ({
    opfsList: overrides.opfsList || vi.fn(async () => ({})),
    opfsWrite: overrides.opfsWrite || vi.fn(async () => {}),
    opfsFlush: overrides.opfsFlush || vi.fn(async () => {}),
    opfsUnlink: overrides.opfsUnlink || vi.fn(async () => {}),
  }))
  vi.doMock('../../web/runtime-manifest.mjs', () => ({
    assertRuntimeManifest: vi.fn(),
  }))
  vi.doMock('../../web/asset-cache.mjs', () => ({
    ROOT: '/home/web_user/.local/share/vcmi',
    syncAssets: syncMock,
  }))
  vi.doMock('../../web/loading.mjs', () => ({
    createLoadingView: () => vi.fn(),
  }))
  vi.doMock('../../web/boot-screen.mjs', () => ({
    createTemporaryBoot: () => ({ ready: vi.fn() }),
  }))
  vi.doMock('../../web/offline-release.mjs', () => ({
    refreshOfflineRelease: refreshMock,
    watchOfflineRelease: (callback) => watchCallbacks.push(callback),
  }))
  vi.stubGlobal(
    'fetch',
    overrides.fetch ||
      vi.fn(async () => ({
        ok: true,
        json: async () => ({
          files: [
            {
              path: 'Data/a.lod',
              url: 'a.lod',
              size: 100,
              hash: 'h1',
              chunks: [{ url: 'a.0', offset: 0, size: 100, hash: 'h1' }],
            },
          ],
        }),
      })),
  )
  vi.stubGlobal(
    'navigator',
    overrides.navigator || {
      storage: {
        getDirectory: vi.fn(),
        persist: vi.fn(async () => true),
        estimate: vi.fn(async () => ({ quota: 2e9, usage: 0 })),
      },
      locks: {
        request: (name, opts, callback) =>
          (typeof opts === 'function' ? opts : callback)({}),
      },
    },
  )
  await import('../../web/install.mjs')

  return { watchCallbacks, syncMock, refreshMock }
}

it('installs assets via locks, falls back to temporary mode on low quota or storage failure, and surfaces errors', async () => {
  const { watchCallbacks } = await runInstallScenario()
  const stats = await window.goonkAssetsReady

  expect(stats).toEqual({ downloaded: 10, reused: 0, files: 1 })
  expect(window.goonkCacheStats).toEqual(stats)

  const notice = vi.fn()

  window.addEventListener('goonk-notice', notice)
  watchCallbacks[0]?.({})

  expect(notice).not.toHaveBeenCalled()

  game().dataset.mode = 'map'
  watchCallbacks[0]?.({})

  expect(notice).toHaveBeenCalledOnce()
  expect(notice.mock.lastCall[0].detail).toMatch(/^Mise à jour prête/u)

  window.removeEventListener('goonk-notice', notice)

  await runInstallScenario({
    navigator: {
      storage: {
        getDirectory: vi.fn(),
        persist: vi.fn(() => Promise.reject(new Error('no'))),
        estimate: vi.fn(async () => ({ quota: 10, usage: 10 })),
      },
    },
  })

  expect(await window.goonkAssetsReady).toEqual({ temporary: true })

  localStorage.clear()
  sessionStorage.clear()

  await runInstallScenario({
    syncAssets: async ({ opfs }) => {
      await opfs.list('/x')
    },
    opfsList: async () => {
      throw new Error('Quota exceeded')
    },
  })

  expect(await window.goonkAssetsReady).toEqual({ temporary: true })

  localStorage.clear()
  sessionStorage.clear()

  await runInstallScenario({
    syncAssets: async ({ opfs }) => {
      await opfs.list('/x')
    },
    opfsList: async () => {
      throw new Error('unexpected-boom')
    },
  })

  await expect(window.goonkAssetsReady).rejects.toThrow('unexpected-boom')

  await runInstallScenario({
    fetch: async () => ({ ok: false, status: 500 }),
  })

  await expect(window.goonkAssetsReady).rejects.toThrow('catalogue')

  await runInstallScenario({
    refreshOfflineRelease: async () => true,
  })

  expect(window.goonkAssetsReady).toBeInstanceOf(Promise)
})

it('retains a manifest fetch rejection for a native engine that starts later', async () => {
  const manifest = Promise.withResolvers()
  const fetch = vi.fn(() => manifest.promise)

  await runInstallScenario({ fetch })
  await vi.waitFor(() => expect(fetch).toHaveBeenCalledOnce())

  const failure = new TypeError('Load failed')

  manifest.reject(failure)
  await vi.waitFor(() =>
    expect(statusLine().textContent).toContain(
      'Load failed — Recharge la page',
    ),
  )

  await expect(window.goonkAssetsReady).rejects.toBe(failure)
})

it('handles no-storage fallback, zero needed bytes and rejected storage estimate/cleanup', async () => {
  await runInstallScenario({
    navigator: {},
    fetch: async () => ({
      ok: true,
      json: async () => ({
        files: [
          { path: 'Data/plain.lod', size: 0, hash: 'h0' },
          { path: 'Data/chunks.lod', size: 0, hash: 'h1', chunks: [{}] },
        ],
      }),
    }),
  })

  expect(await window.goonkAssetsReady).toEqual({ temporary: true })

  localStorage.clear()
  sessionStorage.clear()

  await runInstallScenario({
    fetch: async () => ({
      ok: true,
      json: async () => ({
        files: [{ path: 'Data/zero.lod', size: 0, hash: 'h0' }],
      }),
    }),
  })

  expect(await window.goonkAssetsReady).toEqual({
    downloaded: 10,
    reused: 0,
    files: 1,
  })

  await runInstallScenario({
    opfsList: async () => {
      throw new Error('cleanup-fail')
    },
    navigator: {
      storage: {
        getDirectory: vi.fn(),
        persist: vi.fn(async () => true),
        estimate: vi.fn(() => Promise.reject(new Error('estimate-fail'))),
      },
    },
  })

  expect(await window.goonkAssetsReady).toEqual({ temporary: true })
})

it('handles missing status/toast nodes and rejected offline refresh callbacks', async () => {
  let calls = 0
  const { watchCallbacks } = await runInstallScenario({
    refreshOfflineRelease: async () => {
      calls += 1

      if (calls > 1) throw new Error('refresh-fail')

      return false
    },
  })

  await window.goonkAssetsReady
  statusLine().remove()
  watchCallbacks[0]?.({})
  game().dataset.mode = 'map'
  watchCallbacks[0]?.({})

  await runInstallScenario({
    fetch: async () => {
      statusLine()?.remove()

      return { ok: false, status: 503 }
    },
  })

  await expect(window.goonkAssetsReady).rejects.toThrow('catalogue')
})

it.each([
  ['an empty answer', null],
  ['no list of files', { files: 'Data/a.lod' }],
  ['a file without a size', { files: [{ path: 'Data/a.lod', hash: 'h1' }] }],
])(
  'announces a catalogue with %s and installs nothing',
  async (_label, body) => {
    const { syncMock } = await runInstallScenario({
      fetch: vi.fn(async () => ({ ok: true, json: async () => body })),
    })

    await expect(window.goonkAssetsReady).rejects.toThrow(
      'Le catalogue des données est invalide',
    )
    expect(statusLine().textContent).toContain(
      'Le catalogue des données est invalide',
    )
    expect(syncMock).not.toHaveBeenCalled()
  },
)

it('turns a silent storage refusal into the temporary mode', async () => {
  await runInstallScenario({
    syncAssets: async ({ opfs }) => {
      await opfs.list('/x')
    },
    opfsList: () =>
      Promise.reject({ name: 'QuotaExceededError', message: undefined }),
  })

  expect(await window.goonkAssetsReady).toEqual({ temporary: true })

  localStorage.clear()
  sessionStorage.clear()

  await runInstallScenario({
    syncAssets: () => Promise.reject('coupure'),
  })

  await expect(window.goonkAssetsReady).rejects.toBe('coupure')
})

it('installs a file delivered in one piece', async () => {
  const file = { path: 'Data/a.lod', url: 'a.lod', size: 100, hash: 'h1' }
  const fetchManifest = vi.fn(async (_address) => ({
    ok: true,
    json: async () => ({ files: [file] }),
  }))

  const { syncMock } = await runInstallScenario({ fetch: fetchManifest })

  await window.goonkAssetsReady

  expect(syncMock).toHaveBeenCalledOnce()
  expect(fetchManifest).toHaveBeenCalledOnce()

  const [[manifestAddress]] = fetchManifest.mock.calls
  const [located] = window.goonkAssetURLs
  const expectedAddress = new URL(file.url, manifestAddress).href

  expect(new URL(manifestAddress).pathname).toMatch(/\/asset-manifest\.json$/u)
  expect(new URL(manifestAddress).pathname).not.toContain('/generated/')
  expect(located.url).toBe(expectedAddress)
  expect(located.chunks).toBeUndefined()
})
