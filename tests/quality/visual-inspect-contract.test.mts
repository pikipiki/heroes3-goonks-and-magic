import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, expect, it, vi } from 'vitest'

import type {
  InspectionFixture,
  ScreenMap,
} from './visual-inspect-contract.test.types.mts'

const hooks = vi.hoisted(() => ({
  plan: vi.fn(),
  cache: vi.fn(),
  pixels: vi.fn(),
}))

vi.mock('./visual/planner.mjs', () => ({ planRun: hooks.plan }))
vi.mock('./visual/workspace.mjs', () => ({ cacheRoot: hooks.cache }))
vi.mock('./visual/dependency-map.mjs', () => ({
  openDependencyMap: (data: ScreenMap) => ({
    screens: new Map(
      data.screens.map((entry) => [
        entry.key,
        {
          files: new Set(entry.files),
          tokens: new Set(entry.tokens),
          variants: entry.variants,
        },
      ]),
    ),
  }),
}))
vi.mock('./visual/duplicates.mjs', () => ({
  definitionDuplicates: () => ['definitions'],
  discardedCaptures: () => ['discarded'],
  pixelDuplicates: hooks.pixels,
  renderDuplicates: () => '# Report',
  repeatedWorkflowSteps: (content: string) => [content],
}))

import { duplicates, explain, show } from './visual/inspect.mjs'

const directories: string[] = []

function fixture(): InspectionFixture {
  const root = mkdtempSync(join(tmpdir(), 'inspect-contract-'))

  directories.push(root)

  const baselineDir = join(root, 'baseline')

  mkdirSync(baselineDir)
  mkdirSync(join(root, 'logs'))

  const output = vi.spyOn(console, 'log').mockImplementation(() => {})

  return { root, baselineDir, output }
}

function queue(root: string, data: unknown): void {
  writeFileSync(join(root, 'queue.json'), JSON.stringify(data))
}

function messages(output: InspectionFixture['output']): string {
  return output.mock.calls.flat().join('\n')
}

afterEach(() => {
  vi.restoreAllMocks()

  for (const root of directories.splice(0))
    rmSync(root, { force: true, recursive: true })
})
it('explains changed and unchanged entries and reports dependency metadata only when present', () => {
  const { root, baselineDir, output } = fixture()

  queue(root, {
    context: { baselineDir },
    impact: {
      screens: { 'alpha/item': ['changed dependency'] },
      skipped: ['beta/item'],
    },
  })

  expect(() => explain({ positional: [] }, root)).toThrow('Usage')

  explain({ positional: ['alpha/item'] }, root)

  expect(messages(output)).toContain('alpha/item : capturé')

  writeFileSync(
    join(baselineDir, 'dependency-map.json'),
    JSON.stringify({
      screens: [
        {
          key: 'alpha/item',
          files: ['a.css', 'b.js'],
          tokens: ['item'],
          variants: 4,
        },
      ],
    }),
  )
  explain({ positional: ['item'] }, root)

  expect(messages(output)).toContain('beta/item : prouvé inchangé')
  expect(messages(output)).toContain(
    '2 fichiers chargés dont 1 feuilles de style, 1 jetons DOM, 4 variantes',
  )
  expect(messages(output)).toContain('changed dependency')

  explain({ positional: ['missing'] }, root)

  expect(messages(output)).toContain('écran inconnu')
})
it('filters job summaries and excludes identical results while retaining failed logs', () => {
  const { root, output } = fixture()

  queue(root, {
    jobs: [
      {
        id: 'alpha',
        suite: 'sample',
        status: 'failed',
        attempts: 2,
        history: [
          {
            status: 'failed',
            classification: 'environment',
            seconds: 2,
            reason: 'problem',
          },
          { status: 'pending' },
        ],
        results: [
          { status: 'différent', image: 'changed.png', changedPixels: 3 },
          { status: 'absent', image: 'missing.png' },
          { status: 'identique', image: 'same.png' },
        ],
      },
      {
        id: 'beta',
        suite: 'sample',
        status: 'passed',
        attempts: 1,
        history: [],
      },
      {
        id: 'gamma',
        suite: 'sample',
        status: 'failed',
        attempts: 1,
        history: [],
      },
    ],
  })
  writeFileSync(join(root, 'logs', 'alpha.log'), 'line from failure')
  writeFileSync(join(root, 'logs', 'beta.log'), 'not a failure')
  show({ positional: [] }, root)

  expect(messages(output)).toContain('alpha · failed')
  expect(messages(output)).toContain('gamma · failed')
  expect(messages(output)).toContain('failure')
  expect(messages(output)).toContain('changed.png 3')
  expect(messages(output)).not.toContain('same.png')
  expect(messages(output)).not.toContain('beta · passed')

  show({ positional: ['beta'] }, root)

  expect(messages(output)).toContain('beta · passed')
  expect(messages(output)).not.toContain('not a failure')

  show({ positional: ['unknown'] }, root)

  expect(messages(output)).toContain('Aucun job correspondant.')
})
it('writes equivalent machine-readable and human-readable duplicate reports with and without a baseline', async () => {
  const { root, baselineDir, output } = fixture()

  mkdirSync(join(root, '.github', 'workflows'), { recursive: true })
  writeFileSync(join(root, '.github', 'workflows', 'pages.yml'), 'workflow')
  hooks.cache.mockReturnValue(root)
  hooks.pixels.mockReturnValue(['pixels'])
  hooks.plan.mockResolvedValue({ context: { baselineDir } })
  await duplicates({ base: 'reference' }, root)

  expect(hooks.plan).toHaveBeenCalledWith(root, {
    mode: 'full',
    base: 'reference',
    filters: { suites: ['__none__'] },
  })
  expect(readFileSync(join(root, 'duplicates.md'), 'utf8')).toBe('# Report')
  expect(
    JSON.parse(readFileSync(join(root, 'duplicates.json'), 'utf8')),
  ).toEqual({
    pixels: ['pixels'],
    discarded: ['discarded'],
    workflow: ['workflow'],
    definitions: ['definitions'],
  })

  hooks.plan.mockResolvedValue({
    context: { baselineDir: join(root, 'absent') },
  })
  await duplicates({}, root)

  const duplicateReport: unknown = JSON.parse(
    readFileSync(join(root, 'duplicates.json'), 'utf8'),
  )

  if (!(duplicateReport instanceof Object) || !('pixels' in duplicateReport)) {
    throw new Error('Missing duplicate pixel report')
  }

  expect(duplicateReport.pixels).toBeNull()
  expect(messages(output)).toContain('Rapport :')
})
