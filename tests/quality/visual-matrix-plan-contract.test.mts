import { expect, it, vi } from 'vitest'

vi.mock('node:fs', async (importOriginal) => {
  const actual = await importOriginal<typeof import('node:fs')>()

  return {
    ...actual,
    readFileSync(
      path: Parameters<typeof actual.readFileSync>[0],
      ...args: [options?: Parameters<typeof actual.readFileSync>[1]]
    ): ReturnType<typeof actual.readFileSync> {
      if (
        typeof path === 'string' &&
        path.endsWith('/tests/quality/compare-screen-matrix.mjs')
      )
        return "const mobileScreens = ['alpha', 'setup',]"

      return actual.readFileSync(path, ...args)
    },
  }
})
vi.mock('../../work/browser-tests/material-screen-cases.mjs', () => ({
  matrixViewports: {
    phone: [{ width: 320 }],
    tablet: [{ width: 800 }],
    desktop: [{ width: 1200 }],
  },
  supplementalScreenSuites: {
    extras: [
      ['beta', {}],
      ['gamma', {}],
    ],
  },
}))

import {
  captureEnvironment,
  engines,
  expectedImages,
  gameplayScreens,
  imageFile,
  isMatrixSuite,
  languages,
  matrixSuites,
  preflightFormats,
  screenGroups,
  screenInventory,
  suiteFormats,
  suiteScreens,
} from './visual/matrix-plan.mjs'

it('plans the declared matrix and adds the special desktop slot only to the base suite', () => {
  expect(gameplayScreens).toEqual(['alpha', 'setup'])
  expect(matrixSuites).toEqual(['gameplay', 'extras'])
  expect(isMatrixSuite('gameplay')).toBe(true)
  expect(isMatrixSuite('extras')).toBe(true)
  expect(isMatrixSuite('unknown')).toBe(false)
  expect(suiteScreens('extras')).toEqual(['beta', 'gamma'])
  expect(suiteScreens('unknown')).toEqual(gameplayScreens)
  expect(screenInventory()).toEqual({
    gameplay: ['alpha', 'setup', 'hosted-home'],
    extras: ['beta', 'gamma'],
  })
  expect(suiteFormats('gameplay').desktop).toEqual({
    widths: [1200],
    screens: ['hosted-home'],
  })
  expect(suiteFormats('extras')).toEqual({
    phone: { widths: [320], screens: ['beta', 'gamma'] },
    tablet: { widths: [800], screens: ['beta', 'gamma'] },
  })
  expect(engines).toEqual(['chromium', 'webkit'])
  expect(languages).toEqual(['fr', 'en'])

  const files = expectedImages('gameplay')

  expect(files).toHaveLength(20)
  expect(new Set(files).size).toBe(20)
  expect(files).toContain(imageFile('webkit', 'hosted-home', 'en', 1200))
  expect(expectedImages('extras')).toHaveLength(16)
})

it('samples the affected preflight screens without changing the full comparison', () => {
  const full = suiteFormats('gameplay')

  expect(preflightFormats(full)).toBe(full)
  expect(preflightFormats(full, 'setup,alpha,setup')).toEqual({
    phone: { screens: ['setup', 'alpha'], widths: [320, 716] },
  })
  expect(() => preflightFormats(full, 'hosted-home')).toThrow(
    'Invalid preflight selection',
  )
  expect(() => preflightFormats(full, '')).toThrow(
    'Invalid preflight selection',
  )
})

it('separates special labels and suppresses duplicate setup capture by default', () => {
  const list: [string, ...string[]] = [
    'alpha',
    'setup',
    'town-army-split',
    'hosted-recovery-fixture',
  ]

  expect(screenGroups(list)).toEqual([
    { screens: ['alpha'], suffix: '' },
    { screens: ['setup'], suffix: '-setup' },
    { screens: ['town-army-split'], suffix: '-town-army-split' },
    {
      screens: ['hosted-recovery-fixture'],
      suffix: '-hosted-recovery-fixture',
    },
  ])
  expect(screenGroups(list, { withDiscardedSetup: true })[0].screens).toEqual([
    'alpha',
    'setup',
  ])
  expect(screenGroups(['alpha'])).toEqual([{ screens: ['alpha'], suffix: '' }])
  expect(screenGroups([])).toEqual([])
})

it('builds a capture environment without accidentally retaining optional values from the fixture', () => {
  const args = {
    screens: ['alpha', 'beta'],
    format: 'phone',
    width: 320,
    language: 'en',
    destination: '/virtual/out',
    label: 'fixture',
    captureSource: 'after',
  }
  const base = captureEnvironment(args)

  expect(base).toMatchObject({
    UI_CASES: 'alpha,beta',
    UI_FORMAT: 'phone',
    UI_ENGINE: '',
    UI_LANGUAGE: 'en',
    UI_SIZE: '320',
    UI_CAPTURE_DIR: '/virtual/out',
    UI_REPORT_PREFIX: '/virtual/out/fixture',
    UI_MATRIX_CAPTURE_SOURCE: 'after',
    UI_COMPARE_BASELINE: '0',
  })
  expect(
    captureEnvironment({
      ...args,
      engine: 'webkit',
      dependencyDir: '/virtual/dep',
    }),
  ).toMatchObject({ UI_ENGINE: 'webkit', UI_DEPENDENCY_DIR: '/virtual/dep' })
})
