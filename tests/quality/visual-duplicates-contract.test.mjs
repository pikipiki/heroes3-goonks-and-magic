import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { PNG } from 'pngjs'
import { expect, it, vi } from 'vitest'

vi.mock('../../work/browser-tests/material-screen-cases.mjs', () => ({
  screenCases: [
    ['alpha', { value: 1 }, 'open'],
    ['setup', { value: 2 }, 'close'],
    ['excluded', { value: 3 }],
  ],
  supplementalScreenSuites: {
    extras: [
      ['alpha', { value: 1 }, 'open'],
      ['beta', { value: 2 }, 'close'],
      ['missing', { value: 4 }],
    ],
  },
  stateFor: (entry) => entry[1],
}))
vi.mock('./visual/matrix-plan.mjs', () => {
  const formats = {
    gameplay: {
      phone: { screens: ['alpha', 'setup'], widths: [320] },
      tablet: { screens: ['alpha'], widths: [640] },
    },
    extras: { phone: { screens: ['alpha', 'beta', 'missing'], widths: [320] } },
  }
  return {
    engines: ['chromium', 'webkit'],
    languages: ['en', 'fr'],
    matrixSuites: Object.keys(formats),
    suiteFormats: (suite) => formats[suite],
    suiteScreens: (suite) => [
      ...new Set(
        Object.values(formats[suite]).flatMap((format) => format.screens),
      ),
    ],
    imageFile: (engine, screen, language, width) =>
      `${engine}-${screen}-${language}-${width}.png`,
  }
})

import {
  definitionDuplicates,
  discardedCaptures,
  pixelDuplicates,
  renderDuplicates,
  repeatedWorkflowSteps,
} from './visual/duplicates.mjs'

function image(root, suite, screen, width, tint) {
  mkdirSync(join(root, suite), { recursive: true })
  const png = new PNG({ width: 1, height: 1 })
  png.data.set([tint, 20, 30, 255])
  for (const engine of ['chromium', 'webkit'])
    for (const language of ['en', 'fr'])
      writeFileSync(
        join(root, suite, `${engine}-${screen}-${language}-${width}.png`),
        PNG.sync.write(png),
      )
}

it('only calls identical complete pixel sets duplicates and records missing captures', () => {
  const root = mkdtempSync(join(tmpdir(), 'duplicate-fixture-'))
  try {
    image(root, 'gameplay', 'alpha', 320, 10)
    image(root, 'gameplay', 'alpha', 640, 40)
    image(root, 'gameplay', 'setup', 320, 20)
    image(root, 'extras', 'alpha', 320, 10)
    image(root, 'extras', 'beta', 320, 50)
    expect(pixelDuplicates(root)).toEqual({
      duplicates: [['gameplay/alpha', 'extras/alpha']],
      incomplete: ['extras/missing'],
    })
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

it('distinguishes duplicate identifiers from duplicate definitions and excludes out-of-scope cases', () => {
  expect(definitionDuplicates()).toEqual({
    sameId: [{ screen: 'alpha', suites: ['gameplay', 'extras'] }],
    sameDefinition: [
      ['gameplay/alpha', 'extras/alpha'],
      ['gameplay/setup', 'extras/beta'],
    ],
  })
  expect(discardedCaptures()).toEqual([
    {
      suite: 'gameplay',
      screen: 'setup',
      captures: 4,
      reason: expect.any(String),
    },
  ])
})

it('recognizes explicit and implicit workflow suites and identifies missing comparisons', () => {
  const command = 'node compare-screen-matrix.mjs "ref" "out"'
  expect(repeatedWorkflowSteps(`${command}\n${command} gameplay`)).toEqual({
    compared: ['gameplay'],
    repeated: [{ suite: 'gameplay', total: 2 }],
    missing: ['extras'],
  })
  expect(repeatedWorkflowSteps(`${command}\n${command} extras`)).toEqual({
    compared: ['gameplay', 'extras'],
    repeated: [],
    missing: [],
  })
})

it('renders absence, incomplete results, duplicates and repeat warnings explicitly', () => {
  const empty = {
    discarded: [],
    workflow: { repeated: [], missing: [] },
    definitions: { sameId: [], sameDefinition: [] },
  }
  expect(renderDuplicates({ ...empty, pixels: null })).toContain(
    'Pas de références complètes',
  )
  expect(
    renderDuplicates({ ...empty, pixels: { duplicates: [], incomplete: [] } }),
  ).toContain('- Aucun.')
  const report = renderDuplicates({
    pixels: { duplicates: [['first', 'second']], incomplete: ['third'] },
    discarded: discardedCaptures(),
    workflow: repeatedWorkflowSteps(
      'compare-screen-matrix.mjs "a" "b"\ncompare-screen-matrix.mjs "a" "b"',
    ),
    definitions: definitionDuplicates(),
  })
  expect(report).toContain('first = second')
  expect(report).toContain('1 écran(s) non vérifiés')
  expect(report).toContain('gameplay/setup : 4 captures')
  expect(report).toContain('gameplay : 2 fois')
  expect(report).toContain('Suites jamais comparées par pages.yml : extras')
  expect(report).toContain('alpha : gameplay, extras')
  expect(report).toContain('gameplay/setup, extras/beta')
})
