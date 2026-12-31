import { spawnSync } from 'node:child_process'
import { mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { runScreenCapture } from '../../work/browser-tests/screen-capture-process.mts'

import type { CaptureProcess } from './screen-capture-process.test.types.mts'

vi.mock(import('node:child_process'), () => ({ spawnSync: vi.fn() }))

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
let destination: string

beforeEach(() => {
  destination = mkdtempSync(join(tmpdir(), 'goonk-capture-retry-'))
  vi.spyOn(process.stderr, 'write').mockReturnValue(true)
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  vi.mocked<CaptureProcess>(spawnSync).mockReset()
})

afterEach(() => {
  rmSync(destination, { recursive: true, force: true })
  vi.restoreAllMocks()
})

function capture(): void {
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
    vi.mocked<CaptureProcess>(spawnSync)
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

    if (!vi.isMockFunction(spawnSync)) {
      throw new Error('Missing capture process mock')
    }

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
      vi.mocked<CaptureProcess>(spawnSync).mockReturnValueOnce(result)

    expect(capture).toThrow(message)
    expect(spawnSync).toHaveBeenCalledTimes(attempts)
  },
)
