import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import {
  comparisonRoute,
  MISSING,
  NOT_FOUND,
  FOREIGN_URL,
} from './comparison-route.mts'

import type { ComparisonRoute } from './comparison-route.types.mts'
import type {
  CaptureFailure,
  StoryPage,
  StoryResponse,
} from './story-comparator.types.mts'

const doubles = vi.hoisted(() => ({
  mkdir: vi.fn(),
  write: vi.fn(),
  remove: vi.fn(),
  png: vi.fn(),
  launch: vi.fn(),
  compare: vi.fn(),
  exit: vi.fn(),
  close: vi.fn(),
  shutdown: vi.fn(),
  abort: vi.fn(),
  fulfill: vi.fn(),
  click: vi.fn(),
  decode: vi.fn(),
}))

vi.mock('node:fs/promises', () => ({
  mkdir: doubles.mkdir,
  writeFile: doubles.write,
  rm: doubles.remove,
}))
vi.mock('playwright', () => ({ chromium: 'chromium', webkit: 'webkit' }))
vi.mock('pngjs', () => ({ PNG: { sync: { write: doubles.png } } }))
vi.mock('./storybook-pixels.mts', () => ({
  compareStorybookPixels: doubles.compare,
}))
vi.mock('./visual-changes.mts', () => ({ visualExitCode: doubles.exit }))
vi.mock('../../work/browser-tests/stable-capture.mts', () => ({
  launchForCapture: doubles.launch,
}))

const ORIGINAL_ARGS = process.argv
const ORIGINAL_EXIT = process.exitCode
const COMMAND_LINE = [process.execPath, 'compare-storybook.mts']
const PAIRS = 40
const TRIGGERS = 32
const SUCCESS = 200
const UNAVAILABLE = 503
const ORIGIN = 'http://storybook.test'
const OUTSIDE = ORIGIN + '/%2E%2E%2Fsecret'
const IMAGE = Buffer.from('story')

function createPage(failure: CaptureFailure): StoryPage {
  const handlers = new Map<string, (event: Error | StoryResponse) => void>()
  let handle: (request: ComparisonRoute) => Promise<void>

  function register(
    event: string,
    handler: (value: Error | StoryResponse) => void,
  ): void {
    handlers.set(event, handler)
  }

  function route(_pattern: string, handler: typeof handle): void {
    handle = handler
  }

  function status(): number {
    return failure.status ?? SUCCESS
  }

  async function visit(address: string): Promise<void> {
    function location(): string {
      return address
    }

    await handle(comparisonRoute(doubles, FOREIGN_URL))
    await handle(comparisonRoute(doubles, OUTSIDE))
    await handle(comparisonRoute(doubles, ORIGIN + '/missing.js', MISSING))
    await handle(comparisonRoute(doubles, address, failure.route))
    handlers.get('response')?.({ status, url: location })

    if (failure.script) {
      handlers.get('pageerror')?.(failure.script)
    }
  }

  function evaluate(callback: () => Promise<void>): Promise<void> {
    return callback()
  }

  const getByRole = vi
    .fn()
    .mockReturnValue({ click: doubles.click, waitFor: vi.fn() })
  const mouse = { move: vi.fn() }
  const screenshot = vi.fn().mockReturnValue(IMAGE)
  const setDefaultTimeout = vi.fn()

  return {
    on: register,
    route,
    goto: visit,
    evaluate,
    getByRole,
    mouse,
    screenshot,
    setDefaultTimeout,
    close: doubles.close,
  }
}

function prepare(failure: CaptureFailure = {}): void {
  function newPage(): StoryPage {
    return createPage(failure)
  }

  doubles.launch.mockResolvedValue({ newPage, close: doubles.shutdown })
}

function compare(): Promise<unknown> {
  return import('./compare-storybook.mts')
}

beforeEach(() => {
  vi.resetModules()
  vi.clearAllMocks()
  process.argv = [...COMMAND_LINE, '/reference', '/output']
  vi.stubGlobal('document', {
    fonts: { ready: Promise.resolve() },
    images: [{ decode: doubles.decode }],
  })
  vi.spyOn(console, 'log').mockImplementation(vi.fn())
  doubles.compare.mockReturnValue({ changedPixels: 0 })
  doubles.exit.mockReturnValue(0)
  prepare()
})

afterEach(() => {
  process.argv = ORIGINAL_ARGS
  process.exitCode = ORIGINAL_EXIT
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

it('compares recruitment stories after opening confirmations and decoding images', async () => {
  await compare()

  expect(doubles.compare).toHaveBeenCalledTimes(PAIRS)
  expect(doubles.remove).toHaveBeenCalledTimes(PAIRS)
  expect(doubles.click).toHaveBeenCalledTimes(TRIGGERS)
  expect(doubles.decode).toHaveBeenCalledTimes(PAIRS * 2)
  expect(doubles.abort).toHaveBeenCalledTimes(PAIRS * 2 * 2)
  expect(doubles.fulfill).toHaveBeenCalledWith({ status: NOT_FOUND })
  expect(doubles.exit).toHaveBeenCalledWith('storybook', 0)
})

it('loads the selected build and writes a diff when a frame changes', async () => {
  process.argv.push('/current')
  doubles.compare.mockReturnValueOnce({ changedPixels: 1, diff: {} })

  await compare()

  expect(doubles.fulfill).toHaveBeenCalledWith({
    path: '/current/iframe.html',
    contentType: 'text/html',
  })
  expect(doubles.png).toHaveBeenCalledOnce()
  expect(doubles.exit).toHaveBeenCalledWith('storybook', 1)
})

it.each([[], ['/reference']])(
  'rejects missing story paths %j',
  async (...paths: string[]) => {
    process.argv = [...COMMAND_LINE, ...paths]

    await expect(compare()).rejects.toThrow('Usage:')
  },
)

it('reports failed responses and releases both pages', async () => {
  prepare({ status: UNAVAILABLE })

  await expect(compare()).rejects.toThrow('503 ' + ORIGIN)
  expect(doubles.close).toHaveBeenCalledTimes(2)
  expect(doubles.shutdown).toHaveBeenCalledOnce()
})

it('reports script exceptions before comparing frames', async () => {
  prepare({ script: new Error('story error') })

  await expect(compare()).rejects.toThrow('story error')
  expect(doubles.compare).not.toHaveBeenCalled()
})

it('keeps file errors distinct from absent assets', async () => {
  prepare({ route: new Error('denied') })

  await expect(compare()).rejects.toThrow('denied')
})

it('propagates denied file access without reporting a missing asset', async () => {
  const failure = Object.assign(new Error('access denied'), { code: 'EPERM' })

  prepare({ route: failure })

  await expect(compare()).rejects.toBe(failure)
  expect(doubles.compare).not.toHaveBeenCalled()
})

it.each(['disconnected', null, undefined])(
  'stops capture when the file handler throws %j',
  async (reason) => {
    function fail(): never {
      throw reason
    }

    doubles.fulfill.mockImplementationOnce(vi.fn()).mockImplementationOnce(fail)

    const comparison = compare()

    if (reason === null || reason === undefined) {
      await expect(comparison).rejects.toBeInstanceOf(TypeError)
      await expect(comparison).rejects.toThrow(
        `Cannot read properties of ${reason} (reading 'code')`,
      )
    } else {
      await expect(comparison).rejects.toBe(reason)
    }

    expect(doubles.compare).not.toHaveBeenCalled()
    expect(doubles.close).toHaveBeenCalledTimes(2)
    expect(doubles.shutdown).toHaveBeenCalledOnce()
  },
)
