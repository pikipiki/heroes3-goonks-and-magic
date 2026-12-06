import { it, expect, vi, afterEach } from 'vitest'
import {
  TEMPORARY_STARTUP_BYTES,
  temporaryProgress,
  createTemporaryBoot,
  createBootHandoff,
} from '../../web/boot-screen.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  vi.useRealTimers()
  installScreenComponents().dispose()
  document.body.innerHTML = ''
  document.body.removeAttribute('data-goonk-boot')
  delete globalThis.goonkEngineProgress
  delete globalThis.goonkEngineStartupError
  delete window.goonkTemporaryBoot
})

it('drives temporary boot progress, monitor, watchdog, ready dismissal and errors', async () => {
  vi.useFakeTimers()
  vi.stubGlobal('requestAnimationFrame', (callback) => {
    callback()
    return 1
  })
  expect(temporaryProgress(TEMPORARY_STARTUP_BYTES)).toBe(99)
  expect(temporaryProgress(50, 100)).toBe(50)

  document.body.setAttribute('data-goonk-boot', '')
  const status = document.createElement('div')
  document.body.append(status)
  const boot = createTemporaryBoot(status)

  await boot.launching()
  globalThis.goonkEngineProgress = { loaded: 1024, total: 4096 }
  vi.advanceTimersByTime(500)
  globalThis.goonkEngineProgress = null
  vi.advanceTimersByTime(500)

  await boot.start()
  vi.advanceTimersByTime(500)
  boot.plan(0)
  boot.plan(1000)
  boot.progress(500)
  await boot.launching()
  boot.ready()
  boot.progress(100)
  window.dispatchEvent(
    new CustomEvent('goonk-state', { detail: { mode: 'menu' } }),
  )
  window.dispatchEvent(
    new CustomEvent('goonk-state', { detail: { mode: 'map' } }),
  )
  expect(document.querySelector('.temporary-boot-ready')).toBeNull()

  const statusTwo = document.createElement('div')
  document.body.append(statusTwo)
  const reload = vi.fn()
  vi.stubGlobal('location', { href: 'https://example.test/game.html', reload })
  vi.spyOn(console, 'error').mockImplementation(() => {})
  globalThis.goonkEngineStartupError = new Error('boot-err')
  const bootTwo = createTemporaryBoot(statusTwo)
  await Promise.resolve()
  statusTwo.querySelector('button').click()
  expect(reload).toHaveBeenCalledTimes(1)
  bootTwo.fail(new Error('ignored'))

  delete globalThis.goonkEngineStartupError
  const statusThree = document.createElement('div')
  document.body.append(statusThree)
  createTemporaryBoot(statusThree)
  vi.advanceTimersByTime(180000)
  expect(statusThree.textContent).toContain('could not finish loading')
})

it('completes boot handoff and removes the spinner when boot attribute is present', async () => {
  vi.stubGlobal('requestAnimationFrame', (callback) => {
    callback()
    return 1
  })
  const finished = vi.fn()
  const handoff = createBootHandoff({ finish: finished })
  handoff.receive(null)
  handoff.receive({ mode: 'menu', rect: { w: 0, h: 0 } })
  handoff.receive({ mode: 'menu', rect: { w: 320, h: 200 } })
  handoff.receive({ mode: 'menu', rect: { w: 320, h: 200 } })
  expect(handoff.done).toBe(true)
  expect(finished).toHaveBeenCalledTimes(1)

  document.body.setAttribute('data-goonk-boot', '')
  const spinner = document.createElement('div')
  spinner.id = 'spinner'
  document.body.append(spinner)
  const readySpy = vi.fn()
  window.goonkTemporaryBoot = { ready: readySpy }
  vi.resetModules()
  await import('../../web/boot-screen.mjs')
  window.dispatchEvent(
    new CustomEvent('goonk-state', {
      detail: { mode: 'menu', rect: { w: 300, h: 200 } },
    }),
  )
  expect(spinner.isConnected).toBe(false)
  expect(document.querySelector('#spinner')).toBeNull()
  expect(readySpy).toHaveBeenCalledTimes(1)
})

it('keeps the failure notice when loading resumes, without a progress bar', async () => {
  vi.useFakeTimers()
  vi.stubGlobal('requestAnimationFrame', (callback) => {
    callback()
    return 1
  })
  vi.spyOn(console, 'error').mockImplementation(() => {})
  document.body.setAttribute('data-goonk-boot', '')
  const status = document.createElement('div')
  document.body.append(status)
  const boot = createTemporaryBoot(status)
  boot.plan(2048)
  boot.fail(new Error('network'))
  await boot.start()
  vi.advanceTimersByTime(500)
  expect(status.textContent).toContain('could not finish loading')
  const quiet = document.createElement('div')
  document.body.append(quiet)
  const readyBoot = createTemporaryBoot(quiet)
  readyBoot.ready()
  expect(quiet.textContent).not.toContain('100 %')
  expect(
    [...document.querySelectorAll('.temporary-boot-ready')].at(-1).textContent,
  ).toContain('prêt à jouer')
})

it('hands off without a spinner element', async () => {
  vi.stubGlobal('requestAnimationFrame', (callback) => {
    callback()
    return 1
  })
  document.body.setAttribute('data-goonk-boot', '')
  vi.resetModules()
  await import('../../web/boot-screen.mjs')
  window.dispatchEvent(
    new CustomEvent('goonk-state', {
      detail: { mode: 'menu', rect: { w: 300, h: 200 } },
    }),
  )
  expect(document.body.hasAttribute('data-goonk-boot')).toBe(false)
})

it('creates the ready notice only on handoff and never extends it after a duplicate receipt', () => {
  vi.useFakeTimers()
  const status = document.createElement('div')
  document.body.append(status)
  const boot = createTemporaryBoot(status)
  const notice = () => document.querySelector('.temporary-boot-ready')

  expect(notice()).toBeNull()
  boot.ready()
  const displayed = notice()
  expect(displayed.getAttribute('role')).toBe('status')
  expect(displayed.textContent).toContain('prêt à jouer')
  vi.advanceTimersByTime(5999)
  boot.ready()
  expect(notice()).toBe(displayed)
  vi.advanceTimersByTime(1)
  expect(notice()).toBeNull()
  boot.ready()
  expect(notice()).toBeNull()
})
