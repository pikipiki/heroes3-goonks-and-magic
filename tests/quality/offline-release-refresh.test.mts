import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { refreshOfflineRelease } from '../../web/offline-release.mjs'
import { controlNetworkLimits, reachLimit } from './network-limit-fixture.mts'
import {
  FakeWorker,
  acceptOn,
  fakeRegistration,
  stubBrowser,
} from './offline-release-fixtures.mts'

const nextTurn: () => Promise<void> = () =>
  new Promise((resolve) => setImmediate(resolve))

let limits: ReturnType<typeof controlNetworkLimits>

beforeEach(() => {
  limits = controlNetworkLimits()
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

it('stays idle without service worker, isolation, network or controller', async () => {
  const status = vi.fn()

  vi.stubGlobal('navigator', { onLine: true })

  expect(await refreshOfflineRelease(status)).toBe(false)

  stubBrowser({ isolated: false })

  expect(await refreshOfflineRelease(status)).toBe(false)

  stubBrowser({ online: false })

  expect(await refreshOfflineRelease(status)).toBe(false)

  const browser = stubBrowser({
    registration: fakeRegistration(),
    controller: null,
  })

  expect(await refreshOfflineRelease(status)).toBe(false)
  expect(browser.serviceWorker.register).toHaveBeenCalledWith(expect.any(URL), {
    updateViaCache: 'none',
  })
  expect(status).not.toHaveBeenCalled()
})

it('warns when registration fails and reports no update', async () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})

  stubBrowser({ registration: new Error('blocked') })

  expect(await refreshOfflineRelease(vi.fn())).toBe(false)
  expect(warn).toHaveBeenCalledWith('Offline cache unavailable:', 'blocked')

  const { serviceWorker } = stubBrowser()

  serviceWorker.register.mockRejectedValue('blocked')

  expect(await refreshOfflineRelease(vi.fn())).toBe(false)
  expect(warn).toHaveBeenLastCalledWith('Offline cache unavailable:', undefined)
})

it('returns false when nothing is pending, even if the update check fails', async () => {
  const registration = fakeRegistration()

  registration.update.mockRejectedValue(new Error('offline'))
  stubBrowser({ registration })

  expect(await refreshOfflineRelease(vi.fn())).toBe(false)
})

it('reloads when the controller changed during the update check', async () => {
  const registration = fakeRegistration()
  const browser = stubBrowser({ registration })

  registration.update.mockImplementation(async () => {
    browser.serviceWorker.controller = { id: 'new' }
  })
  await refreshOfflineRelease(vi.fn())

  expect(browser.reload).toHaveBeenCalledOnce()
})

it('gives up on a slow update check', async () => {
  const registration = fakeRegistration()

  registration.update.mockReturnValue(new Promise(() => {}))
  stubBrowser({ registration })

  const result = refreshOfflineRelease(vi.fn())

  await reachLimit(limits, 12000)

  expect(await result).toBe(false)
})

it('waits for a downloading release, then reloads if it took control', async () => {
  const installing = new FakeWorker('installing')
  const registration = fakeRegistration({ installing })
  const browser = stubBrowser({ registration })
  const status = vi.fn()
  const result = refreshOfflineRelease(status)

  await nextTurn()

  expect(status).toHaveBeenCalledWith('Téléchargement de la mise à jour…')

  browser.serviceWorker.controller = { id: 'new' }
  installing.become('installed')
  await result

  expect(browser.reload).toHaveBeenCalledOnce()
})

it('stops after an installation that leaves no waiting worker', async () => {
  const installing = new FakeWorker('installing')
  const registration = fakeRegistration({ installing })

  stubBrowser({ registration })

  const result = refreshOfflineRelease(vi.fn())

  await nextTurn()
  installing.become('redundant')

  expect(await result).toBe(false)
})

it('asks a waiting release to activate and reloads when it takes control', async () => {
  const waiting = new FakeWorker('installed')
  const browser = stubBrowser({ registration: fakeRegistration({ waiting }) })

  acceptOn(waiting)

  const status = vi.fn()
  const result = refreshOfflineRelease(status)

  await nextTurn()

  expect(waiting.postMessage).toHaveBeenCalledWith(
    {
      type: 'goonk.apply-offline-release',
      deadline: expect.any(Number),
    } satisfies { type: string; deadline: unknown },
    [expect.anything()],
  )
  expect(status).toHaveBeenLastCalledWith('Application de la mise à jour…')

  browser.switchController()
  await result

  expect(browser.reload).toHaveBeenCalledOnce()
})

it('reloads at once when control switched before the acceptance', async () => {
  const waiting = new FakeWorker('installed')
  const browser = stubBrowser({ registration: fakeRegistration({ waiting }) })

  waiting.postMessage.mockImplementation(() => browser.switchController())
  await refreshOfflineRelease(vi.fn())

  expect(browser.reload).toHaveBeenCalledOnce()
})

it('ignores foreign controller events while waiting for the activation', async () => {
  const waiting = new FakeWorker('installed')
  const browser = stubBrowser({ registration: fakeRegistration({ waiting }) })

  acceptOn(waiting)

  const result = refreshOfflineRelease(vi.fn()).catch((error: unknown) => error)

  await nextTurn()
  browser.serviceWorker.dispatchEvent(new Event('controllerchange'))
  await reachLimit(limits, 8000)

  const observedError = await result

  if (!(observedError instanceof Error)) {
    throw new Error('Expected a pending service worker activation error')
  }

  expect(observedError.message).toBe(
    'La mise à jour est prête mais le navigateur ne l’a pas encore activée.',
  )
})

it('returns false or reloads when the release declines or does not answer', async () => {
  const declined = new FakeWorker('installed')

  stubBrowser({ registration: fakeRegistration({ waiting: declined }) })
  acceptOn(declined, false)

  expect(await refreshOfflineRelease(vi.fn())).toBe(false)

  const silent = new FakeWorker('installed')
  const browser = stubBrowser({
    registration: fakeRegistration({ waiting: silent }),
  })
  const result = refreshOfflineRelease(vi.fn())

  await nextTurn()
  browser.serviceWorker.controller = { id: 'other' }
  await reachLimit(limits, 8000)
  await result

  expect(browser.reload).toHaveBeenCalledOnce()
})

it('handles a release that cannot receive the request', async () => {
  const waiting = new FakeWorker('installed')
  const browser = stubBrowser({ registration: fakeRegistration({ waiting }) })

  waiting.postMessage.mockImplementation(() => {
    browser.serviceWorker.controller = { id: 'new' }

    throw new Error('gone')
  })
  await refreshOfflineRelease(vi.fn())

  expect(browser.reload).toHaveBeenCalledOnce()

  const redundant = new FakeWorker('installed')

  stubBrowser({ registration: fakeRegistration({ waiting: redundant }) })
  redundant.postMessage.mockImplementation(() => {
    redundant.state = 'redundant'

    throw new Error('redundant')
  })

  expect(await refreshOfflineRelease(vi.fn())).toBe(false)

  const broken = new FakeWorker('installed')

  stubBrowser({ registration: fakeRegistration({ waiting: broken }) })
  broken.postMessage.mockImplementation(() => {
    throw new Error('broken')
  })

  await expect(refreshOfflineRelease(vi.fn())).rejects.toThrow('broken')
})

it('waits briefly for an update check when a release appears meanwhile', async () => {
  const worker = new FakeWorker('installed')

  acceptOn(worker, false)

  const registration = fakeRegistration()
  let reads = 0

  Object.defineProperty(registration, 'waiting', {
    get: () => (reads++ === 0 ? null : worker),
  })
  registration.update.mockReturnValue(new Promise(() => {}))
  stubBrowser({ registration })

  const result = refreshOfflineRelease(vi.fn())

  await nextTurn()

  expect(limits.map((limit) => limit.duration)).toEqual([12000, 1500])
  expect(worker.postMessage).not.toHaveBeenCalled()

  if (limits[1] === undefined) {
    throw new Error('Expected the offline update limit')
  }

  limits[1].expire()
  limits[1].expire()

  expect(await result).toBe(false)
  expect(worker.postMessage).toHaveBeenCalledOnce()
})

it('applies the release as soon as the update check ends, without its limit', async () => {
  const worker = new FakeWorker('installed')

  acceptOn(worker, false)

  const registration = fakeRegistration()
  let reads = 0

  Object.defineProperty(registration, 'waiting', {
    get: () => (reads++ === 0 ? null : worker),
  })
  stubBrowser({ registration })

  expect(await refreshOfflineRelease(vi.fn())).toBe(false)
  expect(worker.postMessage).toHaveBeenCalledOnce()

  if (limits[1] === undefined) {
    throw new Error('Expected the offline update limit')
  }

  limits[1].expire()
  await nextTurn()

  expect(worker.postMessage).toHaveBeenCalledOnce()
})

it('stops waiting for an installation that never ends', async () => {
  const installing = new FakeWorker('installing')
  const registration = fakeRegistration({ installing })
  const browser = stubBrowser({ registration })
  const result = refreshOfflineRelease(vi.fn())

  await reachLimit(limits, 120000)

  expect(await result).toBe(false)
  expect(browser.reload).not.toHaveBeenCalled()
})
