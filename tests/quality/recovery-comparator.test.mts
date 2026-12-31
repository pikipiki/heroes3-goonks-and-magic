import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import {
  comparisonRoute,
  MISSING,
  NOT_FOUND,
  FOREIGN_URL,
} from './comparison-route.mts'

import { createSessionRecovery } from '../../src/browser/recovery-session.mts'
import french from '../../src/i18n/fr.json'
import english from '../../src/i18n/en.json'

import type {
  CustomGame,
  RecoveryInfo,
} from '../../src/browser/recovery-progress.mts'
import type { ComparisonRoute } from './comparison-route.types.mts'
import type { RecoveryPage } from './recovery-comparator.types.mts'

const doubles = vi.hoisted(() => ({
  launch: vi.fn(),
  remove: vi.fn(),
  store: vi.fn(),
  shutdown: vi.fn(),
  close: vi.fn(),
  fulfill: vi.fn(),
  abort: vi.fn(),
  compare: vi.fn(),
  mkdir: vi.fn(),
  write: vi.fn(),
  png: vi.fn(),
  exit: vi.fn(),
}))

vi.mock('node:module', () => {
  function loadEngines(): { chromium: string; webkit: string } {
    return { chromium: 'chromium', webkit: 'webkit' }
  }

  function createRequire(): typeof loadEngines {
    return loadEngines
  }

  return { createRequire }
})

vi.mock('node:fs/promises', () => ({
  mkdir: doubles.mkdir,
  rm: doubles.remove,
  writeFile: doubles.write,
}))

vi.mock('pngjs', () => ({ PNG: { sync: { write: doubles.png } } }))
vi.mock('./storybook-pixels.mts', () => ({
  compareStorybookPixels: doubles.compare,
}))
vi.mock('./visual-changes.mts', () => ({ visualExitCode: doubles.exit }))
vi.mock('../../work/browser-tests/silent-audio.mjs', () => ({
  silenceTestAudio: vi.fn(),
}))
vi.mock('../../work/browser-tests/stable-capture.mjs', () => ({
  launchForCapture: doubles.launch,
}))

vi.mock('../../src/browser/ui/material-components.mts', () => ({
  uiText: chooseText,
}))

const ORIGINAL_ARGS = process.argv
const ORIGINAL_EXIT = process.exitCode
const COMMAND_LINE = [process.execPath, 'compare-session-recovery.mjs']
const PAIRS = 96
const ORIGIN = 'http://localhost'
const IMAGE = Buffer.from('recovery')
const ADVANCE = 2000
const CUSTOM: CustomGame = [4, 2, 108, 1, 0]
let locale = 'en'

function chooseText(original: string, translation: string): string {
  return locale === 'fr' ? translation : original
}

function statusText(status: RecoveryInfo): string {
  const messages = locale === 'fr' ? french : english

  switch (status.phase) {
    case 'opening':
      return messages['recovery.searching']
    case 'custom-opening':
      return messages['recovery.preparing']
    case 'starting':
      return messages['recovery.starting']
    case 'returning':
      return messages['recovery.returning']
    case 'ready':
      return status.scenario ?? ''
    case 'failed':
      return status.error ?? ''
    case 'custom-configuring':
    case 'dismissed':
    case 'done':
    case 'idle':
    case 'selecting':
      throw new Error('Unexpected recovery phase')
  }
}

function createControls(address: string): (selector: string) => object {
  let elapsed = 0
  let status: RecoveryInfo
  const commands: number[][] = []
  const custom = new URL(address).searchParams.has('custom-game')
    ? CUSTOM
    : null

  function onStatus(next: RecoveryInfo): void {
    status = next
  }

  function command(action: number, first = 0): void {
    commands.push([action, first])
  }

  function clock(): number {
    return elapsed
  }

  function advanceChoiceWindow(): void {
    elapsed += ADVANCE
  }

  function listSaves(): { name: string }[] {
    return [{ name: 'quest' }, { name: 'older' }]
  }

  const session = createSessionRecovery({
    clock,
    command,
    onStatus,
    custom,
    listSaves,
  })
  const recoveryFixture = {
    commands,
    send: session.update,
    advanceChoiceWindow,
  }

  vi.stubGlobal('window', { recoveryFixture, goonkSessionRecovery: session })
  session.update({ mode: 'menu' })

  function locate(selector: string): object {
    function textContent(): string {
      if (selector === 'h2') {
        return chooseText(english['recovery.title'], french['recovery.title'])
      }

      return statusText(status)
    }

    function isVisible(): boolean {
      return status.canDismiss
    }

    function count(): number {
      return Number(isVisible())
    }

    const waitFor = vi.fn()

    return {
      locator: locate,
      waitFor,
      textContent,
      isVisible,
      count,
      click: session.dismiss,
    }
  }

  return locate
}

function createPage(routeError?: Error, pageError?: Error): RecoveryPage {
  let respond: (request: ComparisonRoute) => Promise<void>
  let report: (issue: Error) => void
  let controls: (selector: string) => object

  function register(_event: string, handler: typeof report): void {
    report = handler
  }

  function route(_pattern: string, handler: typeof respond): void {
    respond = handler
  }

  function addInitScript(
    install: (language: string) => void,
    language: string,
  ): void {
    locale = language
    install(locale)
  }

  async function visit(address: string): Promise<void> {
    await respond(comparisonRoute(doubles, FOREIGN_URL))
    await respond(comparisonRoute(doubles, ORIGIN + '/private'))
    await respond(comparisonRoute(doubles, address))
    await respond(comparisonRoute(doubles, ORIGIN + '/web/lost.css', MISSING))
    await respond(
      comparisonRoute(
        doubles,
        ORIGIN + '/web/session-recovery.mjs',
        routeError,
      ),
    )
    controls = createControls(address)

    if (pageError) {
      report(pageError)
    }
  }

  function locate(selector: string): object {
    return controls(selector)
  }

  function evaluate(
    callback: (state: unknown) => unknown,
    state?: unknown,
  ): unknown {
    return callback(state)
  }

  function waitForFunction(
    check: (phase: string) => boolean,
    phase: string,
  ): void {
    if (!check(phase)) {
      throw new Error('Missing phase ' + phase)
    }
  }

  const mouse = { move: vi.fn() }
  const screenshot = vi.fn().mockReturnValue(IMAGE)

  return {
    on: register,
    route,
    goto: visit,
    locator: locate,
    evaluate,
    waitForFunction,
    mouse,
    screenshot,
    close: doubles.close,
    addInitScript,
  }
}

function prepare(routeError?: Error, pageError?: Error): void {
  function newPage(): RecoveryPage {
    return createPage(routeError, pageError)
  }

  doubles.launch.mockResolvedValue({ newPage, close: doubles.shutdown })
}

function compare(): Promise<unknown> {
  return import('./compare-session-recovery.mjs')
}

function nextFrame(callback: () => void): void {
  callback()
}

beforeEach(() => {
  vi.resetModules()
  vi.clearAllMocks()
  process.argv = [...COMMAND_LINE, '/reference', '/output']
  vi.stubGlobal('localStorage', { setItem: doubles.store })
  vi.stubGlobal('document', { fonts: { ready: Promise.resolve() } })
  vi.stubGlobal('requestAnimationFrame', nextFrame)
  vi.spyOn(console, 'log').mockImplementation(vi.fn())
  vi.spyOn(console, 'error').mockImplementation(vi.fn())
  doubles.compare.mockReturnValue({ changedPixels: 0 })
  doubles.exit.mockReturnValue(1)
  prepare()
})

afterEach(() => {
  process.argv = ORIGINAL_ARGS
  process.exitCode = ORIGINAL_EXIT
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

it('compares every recovery phase with the real session controller', async () => {
  await compare()

  expect(doubles.compare).toHaveBeenCalledTimes(PAIRS)
  expect(doubles.remove).toHaveBeenCalledTimes(PAIRS)
  expect(doubles.close).toHaveBeenCalledTimes(PAIRS * 2)
  expect(doubles.fulfill).toHaveBeenCalledWith({ status: NOT_FOUND })
  expect(doubles.store).toHaveBeenCalledWith('heroes-goonk.language', 'en')
  expect(doubles.store).toHaveBeenCalledWith('heroes-goonk.language', 'fr')
  expect(doubles.exit).not.toHaveBeenCalled()
})

it('reports changes under the recovery suite name', async () => {
  doubles.compare.mockReturnValueOnce({ changedPixels: 1, diff: {} })

  await compare()

  expect(doubles.png).toHaveBeenCalledOnce()
  expect(doubles.exit).toHaveBeenCalledWith('session-recovery', 1)
  expect(process.exitCode).toBe(1)
})

it.each([[], ['/reference']])(
  'rejects missing recovery paths %j',
  async (...paths: string[]) => {
    process.argv = [...COMMAND_LINE, ...paths]

    await expect(compare()).rejects.toThrow('Usage:')
  },
)

it('includes the failing size, locale and phase on a route failure', async () => {
  prepare(new Error('denied'))

  await expect(compare()).rejects.toThrow('Session recovery 360×640 fr opening')
  expect(doubles.close).toHaveBeenCalledOnce()
  expect(doubles.shutdown).toHaveBeenCalledOnce()
})

it('refuses script errors before comparing images', async () => {
  prepare(undefined, new Error('broken recovery'))

  await expect(compare()).rejects.toThrow('Session recovery')
  expect(doubles.compare).not.toHaveBeenCalled()
})
