import { expect, test } from 'vitest'
import {
  analyzeImpact,
  buildDependencyMap,
  openDependencyMap,
  parseImageName,
} from './visual/dependency-map.mjs'

import type { ToolingIndex } from './visual/tooling-graph.mjs'

const inventory = { fixture: ['one', 'two'] }

function record(
  screen: string,
  files: string[],
  tokens: string[],
  engine = 'chromium',
): { suite: string; image: string; files: string[]; tokens: string[] } {
  return {
    suite: 'fixture',
    image: `matrix-after-${engine}-${screen}-fr-800.png`,
    files,
    tokens,
  }
}

function openedMap(
  files: string[] = ['web/example.css', 'web/example.mjs'],
): ReturnType<typeof openDependencyMap> {
  return openDependencyMap(
    buildDependencyMap(
      [
        record('one', files, ['class:panel']),
        record('two', files, ['class:other']),
      ],
      inventory,
    ),
  )
}

interface VisualChange {
  readonly path: string
  readonly before?: string | null
  readonly after?: string | null
}

function impact(
  changes: Iterable<VisualChange>,
  tooling: ToolingIndex = {
    full: new Set<string>(),
    suitesByFile: new Map<string, readonly string[]>(),
  },
): ReturnType<typeof analyzeImpact> {
  return analyzeImpact({ map: openedMap(), changes, inventory, tooling })
}

test('rejects unrelated filenames and out-of-inventory screens and deduplicates variants', () => {
  expect(parseImageName('matrix-before-chromium-one-fr-800.png')).toBeNull()

  const records = [
    record('one', ['web/a.mjs', 'web/b.mjs'], ['class:A', 'tag:ARTICLE']),
    record(
      'one',
      ['web/b.mjs', 'web/a.mjs'],
      ['tag:ARTICLE', 'class:A'],
      'webkit',
    ),
    record('missing', ['web/unrelated.mjs'], ['class:unused']),
    { ...record('one', [], []), image: 'unrelated.png' },
  ]
  const result = buildDependencyMap(records, inventory)

  expect(result.dictionary).toEqual({
    files: ['web/a.mjs', 'web/b.mjs'],
    tokens: ['class:A', 'tag:ARTICLE'],
  })
  expect(result.screens).toEqual({
    'fixture/one': { files: [0, 1], tokens: [0, 1], variants: 2 },
  })

  const screenDependencies =
    openDependencyMap(result).screens.get('fixture/one')

  if (screenDependencies === undefined) {
    throw new Error('Missing fixture screen')
  }

  expect(screenDependencies.tokens).toEqual(new Set(['class:a', 'tag:article']))
})

test('classifies neutral additions, unknown tooling and unavailable suite owners without invalidating screens', () => {
  const added = 'web/new.css'
  const neutral = 'tests/quality/fixture-note.mjs'
  const absent = 'tests/quality/fixture-owner.mjs'
  const result = impact(
    [
      { path: added, before: null, after: '.panel { color: red }' },
      { path: neutral },
      { path: absent },
    ],
    { full: new Set(), suitesByFile: new Map([[absent, ['absent']]]) },
  )

  expect(result.neutral).toEqual([added, neutral])
  expect(result.screens.size).toBe(0)
  expect(result.full).toBe(false)
})

test('uses CSS selectors for a targeted edit, then falls back to loaded files for malformed or removed CSS', () => {
  const path = 'web/example.css'
  const before = '.panel { color: red }'
  const targeted = impact([{ path, before, after: '.panel { color: blue }' }])

  expect([...targeted.screens.keys()]).toEqual(['fixture/one'])

  const screenReasons = targeted.screens.get('fixture/one')

  if (screenReasons === undefined) {
    throw new Error('Missing fixture reasons')
  }

  expect(screenReasons[0]).toContain('color:blue')

  for (const after of ['.panel {', null]) {
    const result = impact([{ path, before, after }])

    expect([...result.screens.keys()]).toEqual(['fixture/one', 'fixture/two'])
    expect(result.screens.get('fixture/one')).toEqual([
      `fichier chargé : ${path}`,
    ])
  }
})

test('caps stored reasons at six while retaining all affected screens', () => {
  const path = 'web/example.mjs'
  const result = impact(
    Array.from({ length: 8 }, () => ({ path, before: '', after: 'export {}' })),
  )

  expect([...result.screens.keys()]).toEqual(['fixture/one', 'fixture/two'])

  for (const reasons of result.screens.values()) {
    expect(reasons).toEqual(Array(6).fill(`fichier chargé : ${path}`))
  }
})

test.each([null, 'export const old = true'])(
  'treats a generated module as the existing public dependency',
  (before) => {
    const path = 'generated/web/example.mjs'
    const result = impact([{ path, before, after: 'export const next = true' }])

    expect(result.ignored).toEqual([])
    expect(result.neutral).toEqual([])
    expect([...result.screens.keys()]).toEqual(['fixture/one', 'fixture/two'])
    expect(result.screens.get('fixture/one')).toEqual([
      'fichier chargé : web/example.mjs',
    ])
  },
)

test('marks pnpm lock and workspace changes as full captures', () => {
  for (const prefix of ['', 'tests/quality/', 'work/browser-tests/']) {
    for (const file of ['pnpm-lock.yaml', 'pnpm-workspace.yaml']) {
      const path = `${prefix}${file}`
      const result = impact([{ path }])

      expect(result.full).toBe(true)
      expect(result.ignored).toEqual([])
      expect(result.neutral).toEqual([])
      expect(result.fullReasons).toEqual([`outil de capture : ${path}`])
    }
  }
})
