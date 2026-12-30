import { screen, userEvent, within } from 'storybook/test'
import { it, expect, vi, afterEach } from 'vitest'
import {
  TEMPORARY_STARTUP_BYTES,
  temporaryProgress,
  createTemporaryBoot,
  createBootHandoff,
} from '../../web/boot-screen.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { announceGameEvent } from './browser-signal-fixtures.mts'
import { controlNetworkLimits, passLimits } from './network-limit-fixture.mts'
import { required } from '../../src/browser/required-value.mts'

import type {
  BootFixtureGlobals,
  BootFixtureWindow,
} from './boot-screen-fixture.types.mts'

declare const globalThis: BootFixtureGlobals
declare const window: BootFixtureWindow

const notices: () => HTMLElement[] = () =>
  screen
    .queryAllByRole('status')
    .filter((status) =>
      /prêt à jouer/u.test(required(status.textContent, 'boot notice text')),
    )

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

it('drives temporary boot progress, monitor, watchdog, ready dismissal and errors', async (): Promise<void> => {
  vi.useFakeTimers()

  const limits = controlNetworkLimits()

  vi.stubGlobal('requestAnimationFrame', (callback: () => void): number => {
    callback()

    return 1
  })

  expect(temporaryProgress(TEMPORARY_STARTUP_BYTES)).toBe(99)
  expect(temporaryProgress(50, 100)).toBe(50)
  expect(TEMPORARY_STARTUP_BYTES).toBe(405 * 1024 * 1024)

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

  expect(limits.map(({ duration }) => duration)).toEqual([180000, 6000])

  await passLimits(limits.slice(0, 1))

  expect(status.textContent).not.toContain('could not finish')

  boot.progress(100)

  for (const mode of ['menu', 'lobby'])
    announceGameEvent('goonk-state', { mode })

  expect(notices()).toHaveLength(1)

  announceGameEvent('goonk-state', { mode: 'map' })

  expect(notices()).toEqual([])

  const statusTwo = document.createElement('div')

  document.body.append(statusTwo)

  const reload = vi.fn()

  vi.stubGlobal('location', { href: 'https://example.test/game.html', reload })
  vi.spyOn(console, 'error').mockImplementation(() => {})
  globalThis.goonkEngineStartupError = new Error('boot-err')

  const bootTwo = createTemporaryBoot(statusTwo)

  await Promise.resolve()

  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })

  await user.click(within(statusTwo).getByRole('button', { name: 'Réessayer' }))

  expect(reload).toHaveBeenCalledTimes(1)

  bootTwo.fail(new Error('ignored'))

  delete globalThis.goonkEngineStartupError

  const statusThree = document.createElement('div')

  document.body.append(statusThree)
  createTemporaryBoot(statusThree)
  await passLimits(limits)

  expect(statusThree.textContent).toContain('could not finish loading')
})

it('completes boot handoff and removes the spinner when boot attribute is present', async (): Promise<void> => {
  vi.stubGlobal('requestAnimationFrame', (callback: () => void): number => {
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
  announceGameEvent('goonk-state', { mode: 'menu', rect: { w: 300, h: 200 } })

  expect(spinner.isConnected).toBe(false)
  expect(readySpy).toHaveBeenCalledTimes(1)
})

it('keeps the failure notice when loading resumes, without a progress bar', async (): Promise<void> => {
  vi.useFakeTimers()
  vi.stubGlobal('requestAnimationFrame', (callback: () => void): number => {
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
  expect(notices()).toHaveLength(1)
})

it('hands off without a spinner element', async (): Promise<void> => {
  vi.stubGlobal('requestAnimationFrame', (callback: () => void): number => {
    callback()

    return 1
  })
  document.body.setAttribute('data-goonk-boot', '')
  vi.resetModules()
  await import('../../web/boot-screen.mjs')
  announceGameEvent('goonk-state', { mode: 'menu', rect: { w: 300, h: 200 } })

  expect(document.body.hasAttribute('data-goonk-boot')).toBe(false)
})

it('creates the ready notice only on handoff and never extends it after a duplicate receipt', async (): Promise<void> => {
  const limits = controlNetworkLimits()
  const status = document.createElement('div')

  document.body.append(status)

  const boot = createTemporaryBoot(status)

  const notice: () => HTMLElement | undefined = () => notices()[0]

  expect(notices()).toEqual([])

  boot.ready()

  const displayed = notice()

  expect(notices()).toEqual([displayed])

  if (displayed === undefined) {
    throw new Error('Missing fixture boot notice')
  }

  expect(displayed.textContent).toContain('prêt à jouer')

  boot.ready()

  expect(notice()).toBe(displayed)
  expect(limits.map(({ duration }) => duration)).toEqual([180000, 6000])

  await passLimits(limits)

  expect(notices()).toEqual([])

  boot.ready()

  expect(notices()).toEqual([])
})
