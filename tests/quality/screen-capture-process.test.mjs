import { spawn, spawnSync } from 'node:child_process'
import { EventEmitter } from 'node:events'
import {
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import {
  runParallelMatrix,
  runScreenCapture,
} from '../../work/browser-tests/screen-capture-process.mjs'

vi.mock(import('node:child_process'), () => ({
  spawn: vi.fn(),
  spawnSync: vi.fn(),
}))

const closed = {
  status: 1,
  stderr: 'locator.count: Target page, context or browser has been closed\n',
}
const crashed = { status: 1, stderr: 'page.evaluate: Target crashed \n' }
const frozen = {
  status: 1,
  stderr:
    'page.screenshot: Timeout 15000ms exceeded.\nCall log:\n  - taking page screenshot\n    - disabled all CSS animations\n  - waiting for fonts to load...\n  - fonts loaded\n\n    at capture.mjs:1:1\n',
}
const missingFonts = {
  status: 1,
  stderr:
    'page.screenshot: Timeout 15000ms exceeded.\nCall log:\n  - taking page screenshot\n  - waiting for fonts to load...\n\n    at capture.mjs:1:1\n',
}
const succeeded = { status: 0, stderr: '' }
const scenarioFailure = { status: 1, stderr: 'Scenario assertion failed\n' }
const stopped = { status: null, signal: 'SIGTERM', stderr: '' }
const startError = new Error('Node could not start the capture process')
let destination

beforeEach(() => {
  destination = mkdtempSync(join(tmpdir(), 'goonk-capture-retry-'))
  vi.spyOn(process.stderr, 'write').mockReturnValue(true)
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  vi.mocked(spawn).mockReset()
  vi.mocked(spawnSync).mockReset()
})

afterEach(() => {
  rmSync(destination, { recursive: true, force: true })
  vi.restoreAllMocks()
})

function capture() {
  runScreenCapture('browser-fixture.mjs', {
    cwd: destination,
    env: { UI_ENGINE: 'webkit' },
    label: 'tablet-820-fr',
    destination,
  })
}

it.each([closed, crashed, frozen])(
  'restarts a failed browser once and discards the incomplete batch only',
  (browserFailure) => {
    writeFileSync(join(destination, 'previous-batch.png'), '')
    vi.mocked(spawnSync)
      .mockImplementationOnce(() => {
        writeFileSync(join(destination, 'incomplete-batch.png'), '')

        return browserFailure
      })
      .mockImplementationOnce(() => {
        expect(readdirSync(destination)).toEqual(['previous-batch.png'])

        writeFileSync(join(destination, 'complete-batch.png'), '')

        return succeeded
      })

    capture()

    expect(console.warn).toHaveBeenCalledOnce()
    expect(process.stderr.write).toHaveBeenCalledExactlyOnceWith(
      browserFailure.stderr,
    )
    expect(spawnSync).toHaveBeenCalledTimes(2)
    expect(spawnSync.mock.calls[0]).toEqual(spawnSync.mock.calls[1])
    expect(readdirSync(destination).sort()).toEqual([
      'complete-batch.png',
      'previous-batch.png',
    ])
  },
)

it.each([
  [[closed, closed], 2, 'exit 1'],
  [[crashed, crashed], 2, 'exit 1'],
  [[frozen, frozen], 2, 'exit 1'],
  [[missingFonts], 1, 'exit 1'],
  [[scenarioFailure], 1, 'exit 1'],
  [[stopped], 1, 'SIGTERM'],
  [[{ error: startError, stderr: '' }], 1, startError.message],
])(
  'propagates the capture error after the allowed attempts',
  (results, attempts, message) => {
    for (const result of results)
      vi.mocked(spawnSync).mockReturnValueOnce(result)

    expect(capture).toThrow(message)
    expect(spawnSync).toHaveBeenCalledTimes(attempts)
  },
)

function startParallelMatrix(before) {
  const children = []

  vi.mocked(spawn).mockImplementation((_program, _args, { env }) => {
    const child = new EventEmitter()

    children.push({ child, env })

    return child
  })

  const reportPrefix = join(destination, 'matrix')
  const report = { before, samples: [] }
  const done = runParallelMatrix('matrix.mjs', { report, reportPrefix })

  return { children, done, reportPrefix }
}

it.each([true, false])(
  'runs both browsers before joining their reports',
  async (before) => {
    const { children, done, reportPrefix } = startParallelMatrix(before)
    const suffix = before ? 'before' : 'after'

    expect(children.map(({ env }) => env.UI_ENGINE)).toEqual([
      'chromium',
      'webkit',
    ])

    for (const { child, env } of children.toReversed()) {
      const samples = [{ engine: env.UI_ENGINE }]

      writeFileSync(
        `${env.UI_REPORT_PREFIX}-${suffix}.json`,
        JSON.stringify({ samples }),
      )
      child.emit('close', 0, null)
    }

    await done

    const report = JSON.parse(
      readFileSync(`${reportPrefix}-${suffix}.json`, 'utf8'),
    )

    expect(report.samples).toEqual([
      { engine: 'chromium' },
      { engine: 'webkit' },
    ])
    expect(readdirSync(destination).sort()).toEqual([
      `matrix-${suffix}.json`,
      `matrix-findings-${suffix}.json`,
    ])
  },
)

it.each([
  ['error', [new Error('Browser spawn failed')], 'Browser spawn failed'],
  ['close', [null, 'SIGTERM'], 'Matrix capture failed in chromium: SIGTERM'],
  ['close', [1, null], 'Matrix capture failed in chromium: 1'],
])(
  'cleans the partial reports after a browser process fails',
  async (event, argumentsList, message) => {
    const { children, done } = startParallelMatrix(false)
    const failed = expect(done).rejects.toThrow(message)
    const [chromium, webkit] = children

    chromium.child.emit(event, ...argumentsList)
    webkit.child.emit('close', 0, null)
    await failed

    expect(readdirSync(destination)).toEqual([])
  },
)

it('retains the diagnostics from the browser that failed its assertions', async () => {
  const { children, done, reportPrefix } = startParallelMatrix(false)
  const failed = expect(done).rejects.toThrow(
    'Matrix capture failed in webkit: 1',
  )
  const [chromium, webkit] = children
  const samples = [{ engine: 'webkit', case: 'home' }]
  const findings = [
    { engine: 'webkit', case: 'home', detail: 'Scenario assertion failed' },
  ]

  writeFileSync(
    `${webkit.env.UI_REPORT_PREFIX}-after.json`,
    JSON.stringify({ samples }),
  )
  writeFileSync(
    `${webkit.env.UI_REPORT_PREFIX}-findings-after.json`,
    JSON.stringify(findings),
  )
  chromium.child.emit('close', 0, null)
  webkit.child.emit('close', 1, null)
  await failed

  const savedFindings = JSON.parse(
    readFileSync(`${reportPrefix}-findings-after.json`, 'utf8'),
  )

  expect(savedFindings).toEqual(findings)
  expect(readdirSync(destination).sort()).toEqual([
    'matrix-after.json',
    'matrix-findings-after.json',
  ])
})
