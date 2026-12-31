import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import {
  comparisonRoute,
  MISSING,
  NOT_FOUND,
  FOREIGN_URL,
} from './comparison-route.mts'

import type { ComparisonRoute } from './comparison-route.types.mts'
import type { LibraryPage } from './hosted-comparator.types.mts'

const doubles = vi.hoisted(() => ({
  launch: vi.fn(),
  verify: vi.fn(),
  remove: vi.fn(),
  keys: vi.fn(),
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

vi.mock('./hosted-library-code-interactions.mts', () => ({
  verifySavedGameCode: doubles.verify,
}))

const ORIGINAL_ARGS = process.argv
const ORIGINAL_EXIT = process.exitCode
const COMMAND_LINE = [process.execPath, 'compare-hosted-library.mjs']
const PAIRS = 80
const CODE_CHECKS = 20
const ORIGIN = 'http://localhost'
const IMAGE = Buffer.from('hosted')
const TITLE = {}

function libraryControls(locale: string): object {
  function locate(): object {
    return controls
  }

  function evaluate(check: (node: object) => boolean): boolean {
    return check(TITLE)
  }

  function textContent(): string {
    return locale === 'fr'
      ? 'Aucune partie mémorisée sur cet appareil.'
      : 'No games saved on this device.'
  }

  const controls = {
    locator: locate,
    waitFor: vi.fn(),
    click: vi.fn(),
    press: doubles.keys,
    getByRole: locate,
    getByText: locate,
    count: vi.fn().mockReturnValue(0),
    textContent,
    getAttribute: vi.fn().mockReturnValue('MuiTypography-body2'),
    evaluate,
  }

  return controls
}

function createPage(routeError?: Error, pageError?: Error): LibraryPage {
  let respond: (request: ComparisonRoute) => Promise<void>
  let report: (issue: Error) => void
  let locale = ''

  function route(_pattern: string, handler: typeof respond): void {
    respond = handler
  }

  function register(_event: string, handler: typeof report): void {
    report = handler
  }

  function addInitScript(
    install: (language: string) => void,
    language: string,
  ): void {
    locale = language
    install(language)
  }

  function evaluate(
    callback: (argument: unknown) => unknown,
    argument?: unknown,
  ): unknown {
    return callback(argument)
  }

  async function visit(): Promise<void> {
    await respond(comparisonRoute(doubles, FOREIGN_URL))
    await respond(comparisonRoute(doubles, ORIGIN + '/private'))
    await respond(comparisonRoute(doubles, ORIGIN + '/fixture'))
    await respond(comparisonRoute(doubles, ORIGIN + '/opfs-worker.js'))
    await respond(
      comparisonRoute(
        doubles,
        ORIGIN + '/relay?alerts=1',
        undefined,
        'Bearer ABCD1234EFGH',
      ),
    )
    await respond(
      comparisonRoute(
        doubles,
        ORIGIN + '/relay?preview=1',
        undefined,
        'Bearer ABCD1234EFGH',
      ),
    )
    await respond(comparisonRoute(doubles, ORIGIN + '/web/lost.css', MISSING))
    await respond(
      comparisonRoute(doubles, ORIGIN + '/web/game-menu.mjs', routeError),
    )

    if (pageError) {
      report(pageError)
    }
  }

  function locate(): object {
    return libraryControls(locale)
  }

  const screenshot = vi.fn().mockReturnValue(IMAGE)
  const mouse = { move: vi.fn() }
  const setDefaultTimeout = vi.fn()

  return {
    route,
    on: register,
    goto: visit,
    addInitScript,
    evaluate,
    locator: locate,
    mouse,
    setDefaultTimeout,
    screenshot,
    close: doubles.close,
  }
}

function prepare(routeError?: Error, pageError?: Error): void {
  function newPage(): LibraryPage {
    return createPage(routeError, pageError)
  }

  doubles.launch.mockResolvedValue({ newPage, close: doubles.shutdown })
}

function compare(): Promise<unknown> {
  return import('./compare-hosted-library.mjs')
}

function nextFrame(callback: () => void): void {
  callback()
}

beforeEach(() => {
  vi.resetModules()
  vi.clearAllMocks()
  vi.stubEnv('GOONK_VISUAL_SHARD', undefined)
  process.argv = [...COMMAND_LINE, '/reference', '/output']
  vi.stubGlobal('localStorage', { setItem: doubles.store })
  vi.stubGlobal('window', { dispatchEvent: vi.fn() })
  vi.stubGlobal('document', {
    fonts: { ready: Promise.resolve() },
    activeElement: TITLE,
  })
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
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

it('compares both languages, both engines and every library state', async () => {
  await compare()

  expect(doubles.compare).toHaveBeenCalledTimes(PAIRS)
  expect(doubles.remove).toHaveBeenCalledTimes(PAIRS)
  expect(doubles.close).toHaveBeenCalledTimes(PAIRS * 2)
  expect(doubles.verify).toHaveBeenCalledTimes(CODE_CHECKS)
  expect(doubles.store).toHaveBeenCalledWith('heroes-goonk.language', 'fr')
  expect(doubles.store).toHaveBeenCalledWith('heroes-goonk.language', 'en')
  expect(doubles.store).toHaveBeenCalledWith('heroes-goonk.hosted-seat', '[]')
  expect(doubles.fulfill).toHaveBeenCalledWith({ status: NOT_FOUND })
  expect(doubles.abort).toHaveBeenCalledTimes(PAIRS * 2 * 2)
  expect(doubles.exit).not.toHaveBeenCalled()
})

it('reports differences only in the selected shard', async () => {
  vi.stubEnv('GOONK_VISUAL_SHARD', '1/2')
  doubles.compare.mockReturnValueOnce({ changedPixels: 1, diff: {} })

  await compare()

  expect(doubles.compare).toHaveBeenCalledTimes(PAIRS / 2)
  expect(doubles.png).toHaveBeenCalledOnce()
  expect(doubles.exit).toHaveBeenCalledWith('hosted-library', 1)
  expect(process.exitCode).toBe(1)
})

it.each([[], ['/reference']])(
  'rejects incomplete library arguments %j',
  async (...paths: string[]) => {
    process.argv = [...COMMAND_LINE, ...paths]

    await expect(compare()).rejects.toThrow('Usage:')
  },
)

it('closes the page and browser when serving a file fails', async () => {
  prepare(new Error('denied'))

  await expect(compare()).rejects.toThrow('empty')
  expect(doubles.close).toHaveBeenCalledOnce()
  expect(doubles.shutdown).toHaveBeenCalledOnce()
})

it('identifies script errors while capturing a saved game', async () => {
  const issue = new Error('saved page failed')
  const newPage = vi
    .fn()
    .mockImplementationOnce(() => createPage())
    .mockImplementationOnce(() => createPage())
    .mockImplementationOnce(() => createPage(undefined, issue))

  doubles.launch.mockResolvedValue({ newPage, close: doubles.shutdown })

  await expect(compare()).rejects.toThrow(/saved.*saved page failed/u)
})
