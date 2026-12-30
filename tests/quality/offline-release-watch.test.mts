import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { watchOfflineRelease } from '../../web/offline-release.mjs'
import {
  FakeWorker,
  fakeRegistration,
  stubBrowser,
} from './offline-release-fixtures.mts'

declare const navigator: { onLine: boolean }

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

it('does nothing without service worker, isolation or registration', async () => {
  vi.stubGlobal('navigator', {})

  expect(await watchOfflineRelease(vi.fn())).toBeTypeOf('function')

  stubBrowser({ isolated: false })
  ;(await watchOfflineRelease(vi.fn()))()
  stubBrowser({ getRegistration: vi.fn(() => Promise.reject(new Error('x'))) })
  ;(await watchOfflineRelease(vi.fn()))()
  stubBrowser({ registration: undefined })
  ;(await watchOfflineRelease(vi.fn()))()
})

it('notifies an already waiting release once', async () => {
  const waiting = new FakeWorker('installed')

  stubBrowser({ registration: fakeRegistration({ waiting }) })

  const ready = vi.fn()
  const stop = await watchOfflineRelease(ready)

  expect(ready).toHaveBeenCalledWith(waiting)

  stop()

  const redundant = new FakeWorker('redundant')

  stubBrowser({ registration: fakeRegistration({ waiting: redundant }) })

  const ignored = vi.fn()

  await watchOfflineRelease(ignored)

  expect(ignored).not.toHaveBeenCalled()

  stubBrowser({ registration: fakeRegistration({ waiting }) })
  await watchOfflineRelease()
})

it('tracks installing workers until they are installed or redundant', async () => {
  const installed = new FakeWorker('installed')

  stubBrowser({ registration: fakeRegistration({ installing: installed }) })

  const first = vi.fn()

  await watchOfflineRelease(first)

  expect(first).toHaveBeenCalledWith(installed)

  const installing = new FakeWorker('installing')
  const registration = fakeRegistration({ installing })

  stubBrowser({ registration })

  const ready = vi.fn()

  await watchOfflineRelease(ready)
  installing.become('activating')

  expect(ready).not.toHaveBeenCalled()

  installing.become('installed')

  expect(ready).toHaveBeenCalledOnce()

  installing.become('installed')

  expect(ready).toHaveBeenCalledOnce()

  const dropped = new FakeWorker('installing')

  registration.installing = dropped
  registration.dispatchEvent(new Event('updatefound'))
  dropped.become('redundant')
  dropped.become('installed')

  expect(ready).toHaveBeenCalledOnce()

  registration.installing = null
  registration.dispatchEvent(new Event('updatefound'))
  registration.installing = installing
  registration.dispatchEvent(new Event('updatefound'))

  expect(ready).toHaveBeenCalledOnce()
})

it('checks for updates when visible and online, at most every 30 seconds', async () => {
  vi.setSystemTime(100000)

  const registration = fakeRegistration()

  registration.update.mockRejectedValue(new Error('offline'))

  const browser = stubBrowser({ registration })
  const stop = await watchOfflineRelease(vi.fn())

  browser.doc.dispatchEvent(new Event('visibilitychange'))

  expect(registration.update).not.toHaveBeenCalled()

  vi.setSystemTime(130000)
  browser.doc.visibilityState = 'hidden'
  browser.doc.dispatchEvent(new Event('visibilitychange'))

  expect(registration.update).not.toHaveBeenCalled()

  browser.doc.visibilityState = 'visible'
  navigator.onLine = false
  browser.doc.dispatchEvent(new Event('visibilitychange'))

  expect(registration.update).not.toHaveBeenCalled()

  navigator.onLine = true
  browser.doc.dispatchEvent(new Event('visibilitychange'))

  expect(registration.update).toHaveBeenCalledOnce()

  browser.win.dispatchEvent(new Event('online'))

  expect(registration.update).toHaveBeenCalledTimes(2)

  stop()
  browser.win.dispatchEvent(new Event('online'))
  browser.doc.dispatchEvent(new Event('visibilitychange'))
  registration.dispatchEvent(new Event('updatefound'))

  expect(registration.update).toHaveBeenCalledTimes(2)
})
