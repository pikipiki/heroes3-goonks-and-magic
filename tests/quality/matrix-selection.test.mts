import { expect, test, vi } from 'vitest'

import {
  supplementalChecks,
  supplementalScreenSuites,
} from '../../work/browser-tests/matrix-suites.mts'
import { requireDialog } from '../../work/browser-tests/matrix-dialogs.mts'
import {
  selectMatrixCases,
  stateFor,
} from '../../work/browser-tests/matrix-selection.mts'
import { campaignDialogScreenCases } from '../../work/browser-tests/campaign-screen-cases.mjs'
import { progressionScreenCases } from '../../work/browser-tests/progression-screen-cases.mts'

import type { ScreenCheck } from '../../work/browser-tests/matrix-suites.types.mts'
import type { MatrixCase } from '../../work/browser-tests/material-screen-cases.types.mts'

test('keeps the original order and references for supplemental selections', () => {
  const cases: MatrixCase[] = [['home', { mode: 'menu' }]]
  const extra: MatrixCase[] = [['tower', { mode: 'dialog' }]]
  const suites = { extra }

  const original = selectMatrixCases(cases, suites)
  const combined = selectMatrixCases(cases, suites, 'phone', '')
  const selected = selectMatrixCases(
    cases,
    suites,
    'tablet',
    'tower,home,tower',
  )

  expect(original).toBe(cases)
  expect(combined).toEqual([...cases, ...extra])
  expect(selected).toEqual(combined)
  expect(selected.at(1)).toBe(extra.at(0))
})

test('filters the dedicated desktop menu independently of mobile screens', () => {
  const desktop = selectMatrixCases([], {}, 'desktop')
  const absent = selectMatrixCases([], {}, 'desktop', 'home')

  expect(desktop).toEqual([
    ['hosted-home', { mode: 'menu', day: 0 }, '#game-menu-toggle'],
  ])
  expect(absent).toEqual([])
})

test('keeps the original campaign and progression states after validation', () => {
  expect(campaignDialogScreenCases.length).toBeGreaterThan(0)
  expect(progressionScreenCases.length).toBeGreaterThan(0)

  for (const entry of campaignDialogScreenCases) {
    const state = stateFor(entry)

    expect(requireDialog(state, 'campaign')).toBe(state)
  }

  for (const entry of progressionScreenCases) {
    const state = stateFor(entry)

    expect(requireDialog(state, 'progression')).toBe(state)
  }
})

test('rejects absent cases, invalid query ids and missing progression choices', () => {
  const malformed = { dialogPresentation: { queryId: 'missing' } }
  const withoutChoices = {
    mode: 'dialog',
    windowToken: 1,
    dialogPresentation: {
      queryId: 1,
      progression: 'tower',
      title: 'Tower',
      lines: [],
    },
  }

  expect(() => stateFor(undefined)).toThrow(TypeError)
  expect(() => requireDialog(malformed, 'campaign')).toThrow(TypeError)
  expect(() => requireDialog(withoutChoices, 'progression')).toThrow(TypeError)
})

test('assigns every supplemental screen once and keeps both hall checks', () => {
  const hallCheck = vi.fn<ScreenCheck>()
  const screens = Object.values(supplementalScreenSuites).flat()
  const names = screens.map(([screen]) => screen)

  const checks = supplementalChecks(hallCheck)

  expect(hallCheck).not.toHaveBeenCalled()
  expect(checks.get('hall-locked')).toBe(hallCheck)
  expect(checks.get('hall-adibou-sold-out')).toBe(hallCheck)
  expect(checks.size).toBe(names.length + 2)

  for (const screen of names) {
    expect(checks.get(screen)).toBeTypeOf('function')
  }
})
