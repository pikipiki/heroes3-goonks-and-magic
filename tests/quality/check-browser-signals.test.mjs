import { afterEach, beforeEach, expect, it, vi } from 'vitest'

const signals = vi.hoisted(() => vi.fn())
const scripts = vi.hoisted(() => vi.fn())
vi.mock('./browser-signals.mjs', () => ({ reportBrowserSignals: signals }))
vi.mock('./page-scripts.mjs', () => ({ reportPageScripts: scripts }))

const { exitCode } = process
const base = 'a'.repeat(40)

beforeEach(() => {
  vi.resetModules()
  vi.clearAllMocks()
  vi.stubEnv('QUALITY_BASE', base)
})

afterEach(() => {
  process.exitCode = exitCode
  vi.unstubAllEnvs()
})

it.each([
  ['passes when both references hold', 0, 0, 0],
  ['fails when the browser signal reference is exceeded', 1, 0, 1],
  ['fails when the page script reference is exceeded', 0, 1, 1],
])('%s', async (_title, signalResult, scriptResult, expected) => {
  signals.mockReturnValue(signalResult)
  scripts.mockReturnValue(scriptResult)

  await import('./check-browser-signals.mjs')

  expect(process.exitCode).toBe(expected)
  for (const report of [signals, scripts])
    expect(report).toHaveBeenCalledExactlyOnceWith(process.argv, base)
})
