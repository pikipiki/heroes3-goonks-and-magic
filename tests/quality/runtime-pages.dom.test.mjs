import { screen } from 'storybook/test'
import { it, expect, vi, afterEach } from 'vitest'
import { batchGameMount } from '../../web/game-mount.mjs'
import { ROOT } from '../../web/asset-cache.mjs'
import { markStorageFailed } from '../../web/game-storage.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { controlNetworkLimits } from './network-limit-fixture.mjs'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  vi.useRealTimers()
  installScreenComponents().dispose()
  document.body.innerHTML = ''
  localStorage.clear()
  sessionStorage.clear()
})

it('batches game asset mounting and falls back cleanly on errors or non-matching mounts', async () => {
  const fallbackGet = vi.fn((mount, callback) =>
    callback(null, { fallback: true }),
  )
  const fallbackLoad = vi.fn((mount, path, callback) =>
    callback(null, { path }),
  )
  const workerCalls = []
  const opfs = {
    getRemoteSet: fallbackGet,
    loadRemoteEntry: fallbackLoad,
    callWorker: (type, payload, callback) => {
      workerCalls.push({ type, payload })
      if (type === 'list') {
        if (payload.fail) callback(new Error('list-fail'))
        else callback(null, { [`${ROOT}/a.bin`]: { size: 10 } })
      } else if (type === 'mount-files') {
        callback(null, [{ ok: 1 }, null])
      } else {
        callback(null)
      }
    },
  }

  const restoreEarly = batchGameMount(opfs, [])
  restoreEarly()
  expect(workerCalls).toEqual([])

  const restore = batchGameMount(opfs, [
    { path: 'a.bin', size: 100 },
    { path: 'big.bin', size: 8192 },
  ])

  const otherMount = { opts: { root: '/other' }, mountpoint: '/other' }
  const folderMount = {
    opts: { root: ROOT, folder: 'saves' },
    mountpoint: ROOT,
  }
  const rootMount = { opts: { root: ROOT }, mountpoint: ROOT }

  const results = []
  opfs.getRemoteSet(otherMount, (err, res) => results.push(res))
  opfs.getRemoteSet(folderMount, (err, res) => results.push(res))
  opfs.loadRemoteEntry(rootMount, `${ROOT}/a.bin`, (err, res) =>
    results.push(res),
  )
  expect(fallbackGet).toHaveBeenCalledTimes(2)
  expect(fallbackLoad).toHaveBeenCalledTimes(1)

  const origCallWorker = opfs.callWorker
  opfs.callWorker = (type, payload, callback) =>
    callback(new Error('list-error'))
  opfs.getRemoteSet(rootMount, (err, res) => results.push(res))
  expect(fallbackGet).toHaveBeenCalledTimes(3)
  opfs.callWorker = origCallWorker

  let listedSet = null
  opfs.getRemoteSet(rootMount, (err, res) => {
    listedSet = res
  })
  expect(listedSet.entries[`${ROOT}/a.bin`].path).toBe(`${ROOT}/a.bin`)

  const loaded = []
  opfs.loadRemoteEntry(rootMount, `${ROOT}/unknown.bin`, (err, res) =>
    loaded.push(res),
  )
  opfs.loadRemoteEntry(rootMount, `${ROOT}/a.bin`, (err, res) =>
    loaded.push(res),
  )
  opfs.loadRemoteEntry(rootMount, `${ROOT}/big.bin`, (err, res) =>
    loaded.push(res),
  )
  await Promise.resolve()

  expect(workerCalls.some((call) => call.type === 'mount-files')).toBe(true)
  expect(loaded).toHaveLength(3)
  expect(fallbackLoad).toHaveBeenCalledTimes(3)

  restore()
  expect(workerCalls.at(-1).type).toBe('release-mount')
})

function verifyStorageHelpLifecycle() {
  const helpButton = document.querySelector('[data-menu=storage-help]')
  const helpBox = () => document.querySelector('#storage-browser-help')
  expect(helpBox()).toBeNull()
  expect(helpButton.getAttribute('aria-expanded')).toBe('false')
  helpButton.click()
  const firstHelp = helpBox()
  expect(firstHelp.textContent).toContain('Safari')
  expect(helpButton.getAttribute('aria-expanded')).toBe('true')
  expect(helpButton.getAttribute('aria-controls')).toBe(firstHelp.id)
  helpButton.click()
  expect(helpBox()).toBeNull()
  expect(firstHelp.isConnected).toBe(false)
  expect(helpButton.getAttribute('aria-expanded')).toBe('false')
  expect(helpButton.hasAttribute('aria-controls')).toBe(false)
  helpButton.click()
  expect(helpBox()?.isConnected).toBe(true)
  expect(helpBox()).not.toBe(firstHelp)
  helpButton.click()
}

function verifyStorageCancellation(clearAction, confirmation) {
  expect(confirmation()).toBeNull()
  clearAction().click()
  const cancelledPrompt = confirmation()
  const cancelledCommand = document.querySelector('#confirm-clear')
  expect(clearAction()).toBeNull()
  expect(document.activeElement).toBe(cancelledCommand)
  document.querySelector('#cancel-clear').click()
  expect(confirmation()).toBeNull()
  expect(document.activeElement).toBe(clearAction())
  cancelledCommand.click()
  return cancelledPrompt
}

it('renders storage manager page, toggles help, clears game data and handles errors', async () => {
  const listMock = vi
    .fn()
    .mockResolvedValueOnce({
      [`${ROOT}/Data/H3.lod`]: { size: 4096 },
      [`${ROOT}/saves/one.vgm1`]: { size: 1024 },
    })
    .mockResolvedValueOnce({
      [`${ROOT}/Data/H3.lod`]: { size: 4096 },
      [`${ROOT}/saves/one.vgm1`]: { size: 1024 },
    })
    .mockResolvedValueOnce({
      [`${ROOT}/saves/one.vgm1`]: { size: 1024 },
    })
    .mockRejectedValueOnce(new Error('storage-offline'))
  const unlinkMock = vi.fn().mockResolvedValue(undefined)
  const flushMock = vi.fn().mockResolvedValue(undefined)

  vi.stubGlobal('caches', {
    keys: vi.fn().mockResolvedValue(['heroes-goonk-shell-v1']),
    delete: vi.fn().mockResolvedValue(true),
  })
  Object.defineProperty(navigator, 'locks', {
    configurable: true,
    value: {
      request: vi.fn((name, opts, callback) => callback({})),
    },
  })
  markStorageFailed(localStorage, sessionStorage)

  document.body.innerHTML = '<main id="storage-manager"></main>'
  vi.resetModules()
  vi.doMock('../../work/vcmi-wasm/lib/html5/opfs-worker.js', () => ({
    opfsList: listMock,
    opfsUnlink: unlinkMock,
    opfsFlush: flushMock,
  }))
  await import('../../web/storage-page.mjs')

  verifyStorageHelpLifecycle()

  const clearAction = () => document.querySelector('#clear-game')
  const confirmation = () => document.querySelector('#clear-confirm')
  await vi.waitFor(() => expect(clearAction()?.disabled).toBe(false))
  const cancelledPrompt = verifyStorageCancellation(clearAction, confirmation)
  expect(listMock).toHaveBeenCalledTimes(1)

  clearAction().click()
  expect(confirmation()).not.toBe(cancelledPrompt)
  const confirmBtn = document.querySelector('#confirm-clear')
  confirmBtn.click()
  confirmBtn.disabled = false
  confirmBtn.click()
  await vi.waitFor(() => {
    expect(document.querySelector('#storage-status').textContent).toContain(
      'données supprimées',
    )
  })
  expect(confirmation()).toBeNull()
  expect(clearAction()?.isConnected).toBe(true)

  listMock.mockRejectedValueOnce(new Error('unlink-boom'))
  clearAction().disabled = false
  clearAction().click()
  document.querySelector('#confirm-clear').click()
  await vi.waitFor(() => {
    expect(document.querySelector('#storage-status').textContent).toContain(
      'indisponible',
    )
  })
  expect(confirmation()?.isConnected).toBe(true)
  vi.doUnmock('../../work/vcmi-wasm/lib/html5/opfs-worker.js')
})

async function runHostingScenario(setup) {
  document.body.innerHTML =
    '<p id="hosting-status"></p><div class="spinner-content"></div>'
  const reload = vi.fn()
  const replace = vi.fn()
  vi.stubGlobal('location', {
    href: 'https://example.test/index.html?lang=fr#top',
    pathname: '/index.html',
    search: '?lang=fr',
    hash: '#top',
    reload,
    replace,
  })
  vi.resetModules()
  vi.doMock('../../web/ui/material-components.mjs', () => ({
    createUIElement: (tag) => document.createElement(tag),
  }))
  setup()
  await import('../../web/hosting-bootstrap.mjs')
  vi.doUnmock('../../web/ui/material-components.mjs')
  return {
    reload,
    replace,
    status: document.querySelector('#hosting-status').textContent,
  }
}

it('bootstraps cross-origin isolation across secure, retry, service worker and isolated paths', async () => {
  let result = await runHostingScenario(() => {
    vi.stubGlobal('isSecureContext', false)
    vi.stubGlobal('crossOriginIsolated', false)
  })
  expect(result.status).toContain('HTTPS')
  document.querySelector('#hosting-retry').click()
  expect(result.reload).toHaveBeenCalledTimes(1)

  result = await runHostingScenario(() => {
    vi.stubGlobal('isSecureContext', true)
    vi.stubGlobal('crossOriginIsolated', true)
  })
  expect(result.replace).toHaveBeenCalledTimes(1)

  const originalNavigator = globalThis.navigator
  result = await runHostingScenario(() => {
    vi.stubGlobal('isSecureContext', true)
    vi.stubGlobal('crossOriginIsolated', false)
    vi.stubGlobal('navigator', {})
  })
  expect(result.status).toContain('navigateur récent')
  vi.stubGlobal('navigator', originalNavigator)

  sessionStorage.setItem('heroes-goonk.isolation./index.html', '2')
  result = await runHostingScenario(() => {
    vi.stubGlobal('isSecureContext', true)
    vi.stubGlobal('crossOriginIsolated', false)
    vi.stubGlobal('navigator', { serviceWorker: {} })
  })
  expect(result.status).toContain('bloqué')
  sessionStorage.clear()

  result = await runHostingScenario(() => {
    vi.stubGlobal('isSecureContext', true)
    vi.stubGlobal('crossOriginIsolated', false)
    vi.stubGlobal('navigator', {
      serviceWorker: {
        register: vi.fn().mockResolvedValue({}),
        ready: Promise.resolve({}),
        controller: {},
      },
    })
  })
  expect(result.reload).toHaveBeenCalledTimes(1)
  sessionStorage.clear()

  result = await runHostingScenario(() => {
    vi.stubGlobal('isSecureContext', true)
    vi.stubGlobal('crossOriginIsolated', false)
    vi.stubGlobal('navigator', {
      serviceWorker: {
        register: vi.fn().mockResolvedValue({}),
        ready: Promise.resolve({}),
        controller: null,
        addEventListener: (name, listener) => {
          if (name === 'controllerchange') queueMicrotask(listener)
        },
      },
    })
  })
  expect(result.reload).toHaveBeenCalledTimes(1)
  sessionStorage.clear()
})

it('reports a timeout when service worker isolation takes too long', async () => {
  const limits = controlNetworkLimits()
  const timeoutPromise = runHostingScenario(() => {
    vi.stubGlobal('isSecureContext', true)
    vi.stubGlobal('crossOriginIsolated', false)
    vi.stubGlobal('navigator', {
      serviceWorker: {
        register: vi.fn().mockResolvedValue({}),
        ready: new Promise(() => {}),
        controller: null,
      },
    })
  })
  await vi.waitFor(() => {
    expect(limits.map((limit) => limit.duration)).toEqual([120000])
  })
  expect(screen.queryByRole('button', { name: 'Réessayer' })).toBeNull()
  limits[0].expire()
  limits[0].expire()
  const result = await timeoutPromise
  expect(result.status).toContain('trop de temps')
  expect(result.reload).not.toHaveBeenCalled()
  expect(screen.getAllByRole('button', { name: 'Réessayer' })).toHaveLength(1)
})
