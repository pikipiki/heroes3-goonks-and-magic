import { afterEach, beforeEach, expect, it, vi } from 'vitest'

const doubles = vi.hoisted(() => ({
  launch: vi.fn(),
  compare: vi.fn(),
  mkdir: vi.fn(),
  remove: vi.fn(),
  write: vi.fn(),
  png: vi.fn(),
  exit: vi.fn(),
}))

vi.mock('node:module', () => {
  function loadEngines() {
    return { chromium: 'chromium', webkit: 'webkit' }
  }

  function createRequire() {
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

const REFERENCE = '/reference'
const OUTPUT = '/output'
const EXPECTED_COMPARISONS = 112
const QUOTE_COMMAND = [121, 1]
const CONFIRM_COMMAND = [122, 1, 60]
const CAPTURE = Buffer.from('quote capture')
const COMMAND_LINE = [process.execPath, 'compare-army-upgrade-quotes.mjs']
const ORIGINAL_ARGS = process.argv
const ORIGINAL_EXIT_CODE = process.exitCode

function quoteRoute(address: string, failure?: Error) {
  function fulfill({ path }: { path?: string }): void {
    if (path && failure) {
      throw failure
    }
  }

  function readAddress(): string {
    return address
  }

  function request() {
    return { url: readAddress }
  }

  const abort = vi.fn()
  const complete = vi.fn(fulfill)

  return { request, abort, fulfill: complete }
}

function createQuoteActions() {
  const commands: number[][] = []
  const openerNode = {}
  let reason = ''
  let confirmed = false

  function reset(): void {
    commands.length = 0
    confirmed = false
  }

  function reply(nextReason: string): void {
    reason = nextReason
  }

  function focus(): void {
    vi.stubGlobal('document', {
      activeElement: openerNode,
      fonts: { ready: Promise.resolve() },
    })
  }

  function supportsCommand(): boolean {
    return reason === 'ready' || reason === 'pending'
  }

  function statusText(): string {
    return confirmed ? 'Upgrading' : 'Not enough resources'
  }

  function isDisabled(): boolean {
    return confirmed || reason === 'insufficientResources'
  }

  function confirmQuote(): void {
    confirmed = true
    commands.push(CONFIRM_COMMAND)
  }

  function openQuote(): void {
    commands.push(QUOTE_COMMAND)
  }

  return {
    reset,
    reply,
    focus,
    openerNode,
    commands,
    supportsCommand,
    statusText,
    isDisabled,
    confirmQuote,
    openQuote,
  }
}

function createQuoteLocator(actions: ReturnType<typeof createQuoteActions>) {
  const {
    focus,
    openerNode,
    openQuote,
    supportsCommand,
    statusText,
    isDisabled,
    confirmQuote,
  } = actions

  function evaluateOpener(inspect: (node: object) => unknown): unknown {
    return inspect(openerNode)
  }

  function locateOpener() {
    return { focus, click: openQuote, evaluate: evaluateOpener }
  }

  function filterRoster() {
    return { locator: locateOpener }
  }

  function statusRole() {
    return { textContent: statusText }
  }

  function boundingBox() {
    return { y: 0, height: 48 }
  }

  function count(): number {
    return 0
  }

  const roster = { filter: filterRoster }
  const dialog = { waitFor: vi.fn(), focus: vi.fn(), getByRole: statusRole }
  const cancel = { waitFor: vi.fn(), click: vi.fn(), isDisabled, boundingBox }
  const confirm = {
    isEnabled: supportsCommand,
    isDisabled,
    count,
    press: confirmQuote,
  }

  function first() {
    return cancel
  }

  function locator(selector: string) {
    if (selector === '.army-roster') {
      return roster
    }

    if (selector === '.army-upgrades-page') {
      return dialog
    }

    if (selector.includes(':visible')) {
      return { first }
    }

    return selector === '[data-army-upgrade-confirm]' ? confirm : cancel
  }

  return locator
}

function createQuotePage(routeError?: Error, pageError?: Error) {
  const actions = createQuoteActions()
  const locator = createQuoteLocator(actions)
  const { reset, reply, commands } = actions
  let routeHandler: (route: ReturnType<typeof quoteRoute>) => Promise<void>
  let reportPageError: (error: Error) => void
  const fixture = { reset, reply, finish: vi.fn(), commands }

  vi.stubGlobal('window', { quoteFixture: fixture })

  function rejectCapture(): void {
    if (pageError) {
      reportPageError(pageError)
    }
  }

  async function visit(): Promise<void> {
    const missing = Object.assign(new Error('missing fixture'), {
      code: 'ENOENT',
    })

    await routeHandler(quoteRoute('http://elsewhere.test/skip'))
    await routeHandler(quoteRoute('http://localhost/skip'))
    await routeHandler(quoteRoute('http://localhost/army-test'))
    await routeHandler(quoteRoute('http://localhost/web/fixture.mjs', missing))
    await routeHandler(
      quoteRoute('http://localhost/web/fixture.mjs', routeError),
    )
    rejectCapture()
  }

  function route(_pattern: string, handler: typeof routeHandler): void {
    routeHandler = handler
  }

  function registerPageError(
    _event: string,
    handler: typeof reportPageError,
  ): void {
    reportPageError = handler
  }

  function addInitScript(
    prepare: (language: string) => unknown,
    language: string,
  ): void {
    prepare(language)
  }

  function evaluate(
    visitPage: (value?: string) => unknown,
    value?: string,
  ): unknown {
    return visitPage(value)
  }

  function waitForFunction(predicate: () => unknown): unknown {
    return predicate()
  }

  function screenshot(): Buffer {
    return CAPTURE
  }

  const setDefaultTimeout = vi.fn()
  const mouse = { move: vi.fn() }
  const close = vi.fn()

  return {
    route,
    goto: visit,
    on: registerPageError,
    evaluate,
    addInitScript,
    locator,
    waitForFunction,
    setDefaultTimeout,
    mouse,
    screenshot,
    close,
  }
}

function provideBrowsers(routeError?: Error, pageError?: Error): void {
  function newPage() {
    return createQuotePage(routeError, pageError)
  }

  doubles.launch.mockResolvedValue({ newPage, close: vi.fn() })
}

function compareQuotes() {
  return import('./compare-army-upgrade-quotes.mjs')
}

beforeEach(() => {
  vi.resetModules()
  vi.clearAllMocks()
  process.argv = [...COMMAND_LINE, REFERENCE, OUTPUT]
  doubles.compare.mockReturnValue({ changedPixels: 0 })
  doubles.png.mockReturnValue(Buffer.from('diff'))
  doubles.exit.mockReturnValue(0)
  vi.stubGlobal('localStorage', { setItem: vi.fn() })
  vi.stubGlobal('requestAnimationFrame', (frame: () => void) => frame())
  provideBrowsers()
})

afterEach(() => {
  process.argv = ORIGINAL_ARGS
  process.exitCode = ORIGINAL_EXIT_CODE
  vi.unstubAllGlobals()
})

it('writes all paired comparisons and clears absent diffs', async () => {
  await compareQuotes()

  expect(doubles.compare).toHaveBeenCalledTimes(EXPECTED_COMPARISONS)
  expect(doubles.remove).toHaveBeenCalledTimes(EXPECTED_COMPARISONS)
  expect(doubles.exit).not.toHaveBeenCalled()
})

it('passes reported differences through the visual gate', async () => {
  doubles.compare.mockReturnValueOnce({ changedPixels: 1, diff: {} })

  await compareQuotes()

  expect(doubles.png).toHaveBeenCalledOnce()
  expect(doubles.exit).toHaveBeenCalledWith('army-quotes', 1)
})

it('requires a reference and output location', async () => {
  process.argv = [...COMMAND_LINE, REFERENCE]

  await expect(compareQuotes()).rejects.toThrow('Usage:')
})

it('reports fixture loading failures with their browser and viewport', async () => {
  provideBrowsers(new Error('route unavailable'))

  await expect(compareQuotes()).rejects.toThrow('chromium, fr, 360x640')
})

it('refuses a page that emits an error', async () => {
  provideBrowsers(undefined, new Error('page failed'))

  await expect(compareQuotes()).rejects.toThrow('Army quote capture failed')
})
