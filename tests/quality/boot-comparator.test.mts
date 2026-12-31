import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import {
  comparisonRoute,
  MISSING,
  NOT_FOUND,
  FOREIGN_URL,
} from './comparison-route.mts'

import type { ComparisonRoute } from './comparison-route.types.mts'
import type { BootPage } from './boot-comparator.types.mts'

const doubles = vi.hoisted(() => ({
  launch: vi.fn(),
  boot: vi.fn(),
  begin: vi.fn(),
  finish: vi.fn(),
  release: vi.fn(),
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
  writeFile: doubles.write,
}))

vi.mock('pngjs', () => ({ PNG: { sync: { write: doubles.png } } }))
vi.mock('./storybook-pixels.mjs', () => ({
  compareStorybookPixels: doubles.compare,
}))
vi.mock('./visual-changes.mts', () => ({ visualExitCode: doubles.exit }))
vi.mock('../../work/browser-tests/silent-audio.mjs', () => ({
  silenceTestAudio: vi.fn(),
}))
vi.mock('../../work/browser-tests/stable-capture.mjs', () => ({
  launchForCapture: doubles.launch,
}))

vi.mock('/web/boot-screen.mjs', () => ({ createTemporaryBoot: doubles.boot }))
vi.mock('./boot-install-fixture.mts', () => ({
  beginInstallFixture: doubles.begin,
  showInstallPhase: vi.fn(),
  assertInstallResult: doubles.finish,
}))

const ORIGINAL_ARGS = process.argv
const ORIGINAL_EXIT = process.exitCode
const COMMAND_LINE = [process.execPath, 'compare-temporary-boot.mjs']
const PAIRS = 64
const ORIGIN = 'http://localhost'
const READY_TEXT = '✓ Jeu chargé — prêt à jouer'
const IMAGE = Buffer.from('capture')
const LOGO = { decode: vi.fn() }

function createPage(
  routeError?: Error,
  pageError?: Error,
  hasLogo = true,
): BootPage {
  let respond: (request: ComparisonRoute) => Promise<void>
  let report: (issue: Error) => void

  function route(_pattern: string, handler: typeof respond): void {
    respond = handler
  }

  function register(_event: string, handler: typeof report): void {
    report = handler
  }

  async function visit(): Promise<void> {
    await respond(comparisonRoute(doubles, FOREIGN_URL))
    await respond(comparisonRoute(doubles, ORIGIN + '/private'))
    await respond(comparisonRoute(doubles, ORIGIN + '/fixture'))
    await respond(comparisonRoute(doubles, ORIGIN + '/dosvcmi.png'))
    await respond(comparisonRoute(doubles, ORIGIN + '/web/lost.css', MISSING))
    await respond(
      comparisonRoute(doubles, ORIGIN + '/web/boot-screen.mjs', routeError),
    )

    if (pageError) {
      report(pageError)
    }
  }

  function querySelector(selector: string): typeof LOGO | null {
    if (selector === '.spinner-logo' && !hasLogo) {
      return null
    }

    return LOGO
  }

  function evaluate(
    callback: (step?: string) => unknown,
    phase?: string,
  ): unknown {
    return callback(phase)
  }

  const spinner = {
    isHidden: vi.fn().mockReturnValue(true),
    isVisible: vi.fn().mockReturnValue(true),
    count: vi.fn().mockReturnValue(0),
  }
  const notice = {
    waitFor: vi.fn(),
    textContent: vi.fn().mockReturnValue(READY_TEXT),
    count: vi.fn().mockReturnValue(0),
  }

  function visibleNotice(): void {
    notice.count.mockReturnValue(1)
  }

  notice.waitFor.mockImplementation(visibleNotice)

  function locate(selector: string): typeof notice | typeof spinner {
    return selector === '#spinner' ? spinner : notice
  }

  vi.stubGlobal('document', {
    fonts: { ready: Promise.resolve() },
    querySelector,
  })

  const screenshot = vi.fn().mockReturnValue(IMAGE)
  const getByRole = vi.fn().mockReturnValue(spinner)

  return {
    route,
    on: register,
    goto: visit,
    evaluate,
    locator: locate,
    getByRole,
    screenshot,
    close: doubles.close,
  }
}

function prepare(routeError?: Error, pageError?: Error, hasLogo = true): void {
  function newPage(): ReturnType<typeof createPage> {
    return createPage(routeError, pageError, hasLogo)
  }

  doubles.launch.mockResolvedValue({ newPage, close: doubles.shutdown })
}

function compare(): Promise<unknown> {
  return import('./compare-temporary-boot.mjs')
}

beforeEach(() => {
  vi.resetModules()
  vi.clearAllMocks()
  process.argv = [...COMMAND_LINE, '/reference', '/site', '/output']
  vi.stubGlobal('window', { dispatchEvent: vi.fn() })
  vi.spyOn(console, 'log').mockImplementation(vi.fn())
  vi.spyOn(console, 'error').mockImplementation(vi.fn())
  doubles.boot.mockReturnValue({
    start: vi.fn(),
    progress: vi.fn(),
    plan: vi.fn(),
    fail: vi.fn(),
    ready: vi.fn(),
  })
  doubles.begin.mockResolvedValue(doubles.release)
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

it('compares each boot phase in both engines and releases every installation', async () => {
  await compare()

  expect(doubles.compare).toHaveBeenCalledTimes(PAIRS)
  expect(doubles.close).toHaveBeenCalledTimes(PAIRS * 2)
  expect(doubles.shutdown).toHaveBeenCalledTimes(2)
  expect(doubles.finish).toHaveBeenCalledTimes(PAIRS)
  expect(doubles.release).toHaveBeenCalledTimes(PAIRS * 2)
  expect(doubles.abort).toHaveBeenCalledTimes(PAIRS * 2 * 2)
  expect(doubles.fulfill).toHaveBeenCalledWith({ status: NOT_FOUND })
  expect(doubles.fulfill).toHaveBeenCalledWith({
    path: '/site/web/boot-screen.mjs',
    contentType: 'text/javascript',
  })
  expect(doubles.exit).not.toHaveBeenCalled()
})

it('reports a differing frame to the temporary boot visual gate even without a logo', async () => {
  prepare(undefined, undefined, false)
  doubles.compare.mockReturnValueOnce({ changedPixels: 1, diff: {} })

  await compare()

  expect(doubles.png).toHaveBeenCalledOnce()
  expect(doubles.exit).toHaveBeenCalledWith('temporary-boot', 1)
  expect(process.exitCode).toBe(1)
})

it.each([[], ['/reference'], ['/reference', '/site']])(
  'rejects incomplete boot arguments %j',
  async (...paths: string[]) => {
    process.argv = [...COMMAND_LINE, ...paths]

    await expect(compare()).rejects.toThrow('Usage:')
  },
)

it('propagates unexpected route errors and closes the page and browser', async () => {
  prepare(new Error('denied'))

  await expect(compare()).rejects.toThrow('denied')
  expect(doubles.close).toHaveBeenCalledOnce()
  expect(doubles.shutdown).toHaveBeenCalledOnce()
})

it('rejects browser errors even when the frame matches', async () => {
  prepare(undefined, new Error('broken page'))

  await expect(compare()).rejects.toThrow('broken page')
})
