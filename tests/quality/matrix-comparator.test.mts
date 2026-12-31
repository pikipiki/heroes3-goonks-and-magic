import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import type * as FileSystem from 'node:fs'
import type { ComparisonRequest } from './matrix-comparator.types.mts'

const doubles = vi.hoisted(() => ({
  mkdir: vi.fn(),
  copy: vi.fn(),
  write: vi.fn(),
  list: vi.fn(),
  exists: vi.fn(),
  capture: vi.fn(),
  impact: vi.fn(),
  report: vi.fn(),
}))

vi.mock('node:fs/promises', () => ({
  copyFile: doubles.copy,
  mkdir: doubles.mkdir,
  readdir: doubles.list,
  writeFile: doubles.write,
}))
vi.mock('node:fs', async (importOriginal) => {
  const files = await importOriginal<typeof FileSystem>()

  return { ...files, existsSync: doubles.exists }
})
vi.mock('../../work/browser-tests/material-screen-cases.mjs', () => ({
  matrixViewports: VIEWPORTS,
  supplementalScreenSuites: { extra: [['home'], ['hosted-recovery-map']] },
}))
vi.mock('../../work/browser-tests/screen-capture-process.mts', () => ({
  runScreenCapture: doubles.capture,
}))
vi.mock('./visual/ci-impact.mjs', () => ({
  baselineShaFile: 'revision',
  screensToCapture: doubles.impact,
}))
vi.mock('./visual/matrix-report.mjs', () => ({
  reportMatrixComparison: doubles.report,
}))

const VIEWPORTS = {
  phone: [{ width: 320 }],
  tablet: [{ width: 820 }],
  desktop: [{ width: 1366 }],
}
const ORIGINAL_ARGS = process.argv
const ORIGINAL_EXIT = process.exitCode
const COMMAND_LINE = [process.execPath, 'compare-screen-matrix.mjs']
const TARGETS = ['/ref', '/runner/output']
const CACHED = '/cache/output/actual'
const HOME = 'matrix-after-chromium-home-fr-320.png'
const REUSED = 'matrix-after-webkit-hosted-recovery-map-en-820.png'
const DEPENDENCY = 'deps-matrix-after-webkit-hosted-recovery-map-en-820.json'
const SCENARIOS = ['home', 'hosted-recovery-map']
const FORMATS = [320, 820]
const ENGINES = ['chromium', 'webkit']
const LANGUAGES = ['fr', 'en']
const EXPECTED: string[] = []

for (const engine of ENGINES) {
  for (const width of FORMATS) {
    for (const screen of SCENARIOS) {
      for (const language of LANGUAGES) {
        EXPECTED.push(
          `matrix-after-${engine}-${screen}-${language}-${width}.png`,
        )
      }
    }
  }
}

function compare(): Promise<unknown> {
  return import('./compare-screen-matrix.mjs')
}

function useCache(): void {
  vi.stubEnv('GOONK_VISUAL_BASELINE', '/cache')
  vi.stubEnv('RUNNER_TEMP', '/runner')
}

function recorded(path: string): boolean {
  return path.endsWith('.reused') || path.endsWith(DEPENDENCY)
}

async function repeat({
  images,
  recaptureCandidate,
  recaptureReference,
}: ComparisonRequest): Promise<number> {
  expect(images).toEqual(EXPECTED)

  await recaptureCandidate('/repeat', new Set(['home']))
  await recaptureReference('/fresh', new Set(['hosted-recovery-map']))

  return 1
}

beforeEach(() => {
  vi.resetModules()
  vi.resetAllMocks()
  vi.stubEnv('GOONK_VISUAL_BASELINE', undefined)
  vi.stubEnv('GOONK_VISUAL_SHARD', undefined)
  vi.stubEnv('GOONK_PREFLIGHT_SCREENS', undefined)
  vi.stubEnv('GOONK_VISUAL_CHANGES', undefined)
  vi.stubEnv('GITHUB_SHA', undefined)
  vi.stubEnv('RUNNER_TEMP', undefined)
  vi.spyOn(console, 'log').mockImplementation(vi.fn())
  vi.spyOn(console, 'warn').mockImplementation(vi.fn())
  process.argv = [...COMMAND_LINE, ...TARGETS, 'extra']
  doubles.report.mockResolvedValue(0)
})

afterEach(() => {
  process.argv = ORIGINAL_ARGS
  process.exitCode = ORIGINAL_EXIT
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})

it('isolates setup and split captures when comparing default gameplay', async () => {
  process.argv = [...COMMAND_LINE, ...TARGETS]

  await compare()

  expect(doubles.capture).toHaveBeenCalledWith(
    expect.any(String),
    expect.objectContaining({ label: 'phone-320-fr-town-army-split' }),
  )
  expect(doubles.capture).toHaveBeenCalledWith(
    expect.any(String),
    expect.objectContaining({ label: 'tablet-820-en-setup' }),
  )
  expect(doubles.capture).toHaveBeenCalledWith(
    expect.any(String),
    expect.objectContaining({ label: 'desktop-1366-fr' }),
  )
  expect(doubles.list).not.toHaveBeenCalled()
  expect(doubles.report).toHaveBeenCalledOnce()
})

it('reuses unchanged images and available dependencies then rechecks mismatches', async () => {
  useCache()
  vi.stubEnv('GITHUB_SHA', 'candidate')
  doubles.list.mockResolvedValue(EXPECTED)
  doubles.exists.mockImplementation(recorded)
  doubles.impact.mockResolvedValue(new Set(['home']))
  doubles.report.mockImplementation(repeat)

  await compare()

  expect(doubles.write).toHaveBeenCalledWith(
    '/runner/output/expected/.reused',
    CACHED,
  )
  expect(doubles.write).toHaveBeenCalledWith(
    '/runner/output/actual/revision',
    'candidate\n',
  )
  expect(doubles.copy).toHaveBeenCalledWith(
    CACHED + '/' + REUSED,
    '/runner/output/actual/' + REUSED,
  )
  expect(doubles.copy).toHaveBeenCalledWith(
    CACHED + '/' + DEPENDENCY,
    '/runner/output/actual/' + DEPENDENCY,
  )
  expect(doubles.copy).not.toHaveBeenCalledWith(
    expect.any(String),
    '/runner/output/actual/' + HOME,
  )
  expect(doubles.capture).toHaveBeenCalledWith(
    expect.any(String),
    expect.objectContaining({ destination: '/repeat', label: 'phone-320-fr' }),
  )
  expect(doubles.capture).toHaveBeenCalledWith(
    expect.any(String),
    expect.objectContaining({
      destination: '/fresh',
      label: 'tablet-820-en-hosted-recovery-map',
    }),
  )
  expect(process.exitCode).toBe(1)
})

it('captures a fresh reference if the cache cannot be listed', async () => {
  useCache()
  doubles.list.mockRejectedValue(new Error('missing'))

  await compare()

  expect(doubles.copy).not.toHaveBeenCalled()
  expect(doubles.capture).toHaveBeenCalledWith(
    expect.any(String),
    expect.objectContaining({ cwd: '/ref' }),
  )
})

it('propagates reference errors for undeclared changes', async () => {
  doubles.capture.mockImplementationOnce(() => {
    throw new Error('capture failed')
  })

  await expect(compare()).rejects.toThrow('capture failed')
  expect(doubles.report).not.toHaveBeenCalled()
})

it('keeps the candidate when only the named suite declares a visual change', async () => {
  vi.stubEnv('GOONK_VISUAL_CHANGES', 'extra')
  doubles.capture.mockImplementationOnce(() => {
    throw new Error('unavailable')
  })

  await compare()

  expect(doubles.capture).toHaveBeenCalledWith(
    expect.any(String),
    expect.objectContaining({ destination: '/runner/output/actual' }),
  )
  expect(doubles.report).not.toHaveBeenCalled()
})

it.each([[], ['/ref'], [...TARGETS, 'unknown']])(
  'rejects invalid matrix arguments %j',
  async (...paths: string[]) => {
    process.argv = [...COMMAND_LINE, ...paths]

    await expect(compare()).rejects.toThrow('Usage:')
  },
)
