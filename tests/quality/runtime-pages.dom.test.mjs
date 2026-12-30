import { createRequire } from 'node:module'
import { screen, userEvent } from 'storybook/test'
import { it, expect, vi, afterEach } from 'vitest'
import { batchGameMount } from '../../web/game-mount.mjs'
import { ROOT } from '../../web/asset-cache.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { controlNetworkLimits } from './network-limit-fixture.mts'
import { installHostingMessages } from './hosting-entry-fixture.mts'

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

const storageButton = (name) => screen.queryByRole('button', { name })

const pressStorageButton = (name) => userEvent.click(storageButton(name))

const hostingMarkup =
  '<p id="hosting-status" role="status"></p><div class="spinner-content"></div>'
const requireFromFixture = createRequire(import.meta.url)
const { inlineHostingBootScreen } = requireFromFixture(
  '../../scripts/boot-screen.mjs',
)
const hostingPageMarkup = inlineHostingBootScreen('<head></head><body></body>')

async function runHostingScenario(
  setup,
  { markup = hostingMarkup, englishCatalogue } = {},
) {
  document.body.innerHTML = markup

  const messages = markup
    ? installHostingMessages(hostingPageMarkup, englishCatalogue)
    : []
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

  try {
    setup()
    await import('../../web/hosting-bootstrap.mjs')
  } finally {
    vi.doUnmock('../../web/ui/material-components.mjs')

    for (const message of messages) {
      message.remove()
    }
  }

  return {
    reload,
    replace,
    status: screen.queryByRole('status')?.textContent,
  }
}

it('bootstraps cross-origin isolation across secure, retry, service worker and isolated paths', async () => {
  let result = await runHostingScenario(() => {
    vi.stubGlobal('isSecureContext', false)
    vi.stubGlobal('crossOriginIsolated', false)
  })

  expect(result.status).toBe('Ouvre ce site en HTTPS pour lancer le jeu.')

  await pressStorageButton('Réessayer')

  expect(result.reload).toHaveBeenCalledTimes(1)

  result = await runHostingScenario(() => {
    vi.stubGlobal('isSecureContext', true)
    vi.stubGlobal('crossOriginIsolated', true)
  })

  expect(result.replace).toHaveBeenCalledExactlyOnceWith(
    new URL('https://example.test/game.html?lang=fr#top'),
  )

  const originalNavigator = globalThis.navigator

  result = await runHostingScenario(() => {
    vi.stubGlobal('isSecureContext', true)
    vi.stubGlobal('crossOriginIsolated', false)
    vi.stubGlobal('navigator', {})
  })

  expect(result.status).toBe(
    'Ce navigateur ne permet pas le démarrage du moteur. Essaie un navigateur récent.',
  )

  vi.stubGlobal('navigator', originalNavigator)

  sessionStorage.setItem('heroes-goonk.isolation./index.html', '2')
  result = await runHostingScenario(() => {
    vi.stubGlobal('isSecureContext', true)
    vi.stubGlobal('crossOriginIsolated', false)
    vi.stubGlobal('navigator', { serviceWorker: {} })
  })

  expect(result.status).toBe(
    'Le démarrage est bloqué. Autorise les service workers pour ce site, puis réessaie.',
  )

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
  expect(
    screen.getByText('Préparation du premier lancement…', { exact: true }),
  ).toBe(screen.getByRole('status'))

  limits[0].expire()
  limits[0].expire()

  const result = await timeoutPromise

  expect(result.status).toBe(
    'Le premier lancement prend trop de temps. Recharge la page.',
  )
  expect(result.reload).not.toHaveBeenCalled()
  expect(screen.getAllByRole('button', { name: 'Réessayer' })).toHaveLength(1)
})

it('uses the saved language for errors and gives a French fallback for missing messages', async () => {
  const preferred = await runHostingScenario(() => {
    localStorage.setItem('heroes-goonk.language', 'en')
    vi.stubGlobal('isSecureContext', false)
  })

  expect(preferred.status).toBe('Open this site over HTTPS to start the game.')
  expect(screen.getByRole('button', { name: 'Try again' })).toBeTruthy()

  const fallback = await runHostingScenario(
    () => {
      localStorage.setItem('heroes-goonk.language', 'en')
      vi.stubGlobal('isSecureContext', false)
    },
    { englishCatalogue: null },
  )

  expect(fallback.status).toBe('Ouvre ce site en HTTPS pour lancer le jeu.')
  expect(screen.getByRole('button', { name: 'Réessayer' })).toBeTruthy()
})

it('uses the French catalogue if the saved language or selected catalogue is inaccessible', async () => {
  const blocked = await runHostingScenario(() => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementationOnce(() => {
      throw new Error('Storage disabled')
    })
    vi.stubGlobal('isSecureContext', false)
  })

  expect(blocked.status).toBe('Ouvre ce site en HTTPS pour lancer le jeu.')

  const malformed = await runHostingScenario(
    () => {
      localStorage.setItem('heroes-goonk.language', 'en')
      vi.stubGlobal('isSecureContext', false)
    },
    { englishCatalogue: '{' },
  )

  expect(malformed.status).toBe('Ouvre ce site en HTTPS pour lancer le jeu.')

  const invalidMessage = JSON.stringify({
    'hosting.startup.secureContextRequired': false,
  })

  const wrongValue = await runHostingScenario(
    () => {
      vi.stubGlobal('isSecureContext', false)
    },
    { englishCatalogue: invalidMessage },
  )

  expect(wrongValue.status).toBe('Ouvre ce site en HTTPS pour lancer le jeu.')
})

it('reports service worker rejection values and supports an incomplete landing shell', async () => {
  const rejected = await runHostingScenario(() => {
    vi.stubGlobal('isSecureContext', true)
    vi.stubGlobal('crossOriginIsolated', false)
    vi.stubGlobal('navigator', {
      serviceWorker: {
        register: vi.fn().mockRejectedValue('Installation indisponible'),
      },
    })
  })

  expect(rejected.status).toBe('Installation indisponible')
  expect(screen.getByRole('button', { name: 'Réessayer' })).toBeTruthy()

  const noLanding = await runHostingScenario(
    () => {
      vi.stubGlobal('isSecureContext', false)
    },
    { markup: '' },
  )

  expect(noLanding.status).toBeUndefined()
  expect(noLanding.reload).not.toHaveBeenCalled()
})
