import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, it } from 'vitest'
import { required } from '../../src/browser/required-value.mts'
import {
  capturedImages,
  captureUnits,
  comparisonGaps,
  expectedImages,
  hostedLibraryCaseNames,
  matrixSuites,
  pagesComparisons,
  parseShard,
  suiteFormats,
} from './visual/matrix-plan.mjs'

import type { ComparisonRecord, CaptureSample } from './visual/matrix-plan.mjs'

const workflow: (name: string) => string = (name) =>
  readFileSync(
    new URL(`../../.github/workflows/${name}.yml`, import.meta.url),
    'utf8',
  )

function qualifiedParts(): string[][] {
  const [, list] = required(
    /\n {8}parts:\n((?: {10}- .+\n)+)/.exec(workflow('qualify-lot')),
    'qualification parts',
  )

  if (list === undefined) {
    throw new Error('Missing qualification list')
  }

  return list
    .trim()
    .split('\n')
    .flatMap((line) => line.trim().slice(2).split(' '))
    .map((part) => part.split(':'))
}

const matrixRecord: (suite: string, shard?: string) => ComparisonRecord = (
  suite,
  shard,
) => {
  const images = expectedImages(suite, shard)

  return { suite, images, captured: images }
}

const matrixRecords: (parts: string[][]) => ComparisonRecord[] = (parts) =>
  parts
    .filter(([suite]) => suite !== 'hosted-library')
    .map(([suite, shard]) =>
      matrixRecord(required(suite, 'matrix suite'), shard),
    )

it('reads a shard and refuses an impossible one', () => {
  expect(parseShard()).toEqual({ index: 1, count: 1 })
  expect(parseShard('')).toEqual({ index: 1, count: 1 })
  expect(parseShard('3/4')).toEqual({ index: 3, count: 4 })

  for (const text of ['0/4', '5/4', '1', '1/0', '1/2/3', 'a/b'])
    expect(() => parseShard(text)).toThrow(
      `Invalid screen matrix shard: ${text}`,
    )
})

it.each([1, 2, 3, 4, 5, 8, 16])(
  'splits every suite in %i parts without a hole or a repeated screen',
  (count) => {
    const shards = Array.from(
      { length: count },
      (entry, position) => `${position + 1}/${count}`,
    )
    const records = matrixSuites.flatMap((suite) =>
      shards.map((shard) => matrixRecord(suite, shard)),
    )

    expect(comparisonGaps(records)).toEqual({
      missing: [],
      repeated: [],
      unexpected: [],
      uncaptured: [],
    })
  },
)

it('keeps whole capture processes together and balances the gameplay parts', () => {
  const whole = captureUnits(suiteFormats('gameplay'))
  const parts = ['1/4', '2/4', '3/4', '4/4'].map((shard) =>
    captureUnits(suiteFormats('gameplay'), shard),
  )

  expect(whole).toHaveLength(20)

  for (const units of parts)
    expect(units.map(({ format }) => format)).toEqual([
      'phone',
      'phone',
      'phone',
      'tablet',
      'desktop',
    ])

  expect(new Set(parts.flat().map((unit) => JSON.stringify(unit)))).toEqual(
    new Set(whole.map((unit) => JSON.stringify(unit))),
  )
})

it('compares every screen of every suite once during a qualification', () => {
  const parts = qualifiedParts()

  expect(comparisonGaps(matrixRecords(parts))).toEqual({
    missing: [],
    repeated: [],
    unexpected: [],
    uncaptured: [],
  })
  expect(parts.filter(([suite]) => suite === 'hosted-library')).toEqual([
    ['hosted-library', '1/2'],
    ['hosted-library', '2/2'],
  ])

  for (const { images } of matrixRecords(parts))
    expect(images.length).toBeGreaterThan(0)
})

it('preserves all hosted library cases when distributing the two engines', () => {
  const chromium = hostedLibraryCaseNames('1/2')
  const webkit = hostedLibraryCaseNames('2/2')
  const whole = hostedLibraryCaseNames()
  const combined = [...chromium, ...webkit]

  expect(chromium).toHaveLength(40)
  expect(webkit).toHaveLength(40)
  expect(new Set(combined).size).toBe(80)
  expect(combined).toEqual(whole)
  expect(chromium.every((name) => name.startsWith('chromium-'))).toBe(true)
  expect(webkit.every((name) => name.startsWith('webkit-'))).toBe(true)
  expect(() => hostedLibraryCaseNames('1/3')).toThrow(
    'Invalid hosted library shard',
  )
})

it('reports a lost part, a repeated part and a foreign screen', () => {
  const parts = qualifiedParts()
  const [gameplayPart] = parts.filter(([suite]) => suite === 'gameplay')

  if (gameplayPart === undefined) {
    throw new Error('Missing gameplay part')
  }

  const [, shard] = gameplayPart
  const lost = parts.filter((part) => part !== gameplayPart)

  expect(comparisonGaps(matrixRecords(lost)).missing).toEqual(
    expectedImages('gameplay', shard).map((image) => `gameplay/${image}`),
  )

  const again = [...parts, ['market']]

  const repeated = comparisonGaps(matrixRecords(again)).repeated
  const expectedRepeated = expectedImages('market').map(
    (image) => `market/${image}`,
  )

  expect(repeated.toSorted()).toEqual(expectedRepeated.toSorted())

  const foreign = [
    ...matrixRecords(parts),
    { suite: 'market', images: ['foreign.png'], captured: ['foreign.png'] },
  ]

  expect(comparisonGaps(foreign).unexpected).toEqual(['market/foreign.png'])
})

it('reports a screen copied from the reference instead of captured', () => {
  const [copied, ...images] = expectedImages('tavern')

  if (copied === undefined) {
    throw new Error('Missing tavern image')
  }

  const sample: (
    engine: string,
    language: string,
    width: number,
  ) => CaptureSample = (engine, language, width) => ({
    engine,
    case: 'tavern',
    language,
    viewport: { width, height: 568 },
  })

  expect(
    capturedImages([
      { samples: [sample('chromium', 'fr', 320)] },
      { samples: [sample('webkit', 'en', 430)] },
    ]),
  ).toEqual([
    'matrix-after-chromium-tavern-fr-320.png',
    'matrix-after-webkit-tavern-en-430.png',
  ])
  expect(
    comparisonGaps([
      { suite: 'tavern', images: [copied, ...images], captured: images },
    ]).uncaptured,
  ).toEqual([`tavern/${copied}`])
  expect(comparisonGaps([{ suite: 'tavern', images }]).uncaptured).toHaveLength(
    images.length,
  )
})

it('captures every screen of a qualification, even with a reused reference', () => {
  const comparisons = readFileSync(
    new URL('./qualify-comparisons.sh', import.meta.url),
    'utf8',
  )

  expect(comparisons).toMatch(/^export GOONK_VISUAL_IMPACT=0$/m)
  expect(workflow('qualify-lot')).toContain('uncaptured: []')
})

it('finds where Pages keeps the screenshots of every suite', () => {
  const comparisons = pagesComparisons(workflow('pages'))

  expect([...comparisons.keys()].sort()).toEqual([...matrixSuites].sort())
  expect(comparisons.get('gameplay')).toEqual({
    artifact: 'visual-baseline-gameplay',
    folder: 'goonk-menu-comparison',
  })
  expect(comparisons.get('mage-guild')).toEqual({
    artifact: 'visual-baseline-town-campaign',
    folder: 'goonk-progression-and-guild/guild',
  })
  expect(comparisons.get('menu-launch')).toEqual({
    artifact: 'visual-baseline-packaged-game',
    folder: 'goonk-menu-launch-comparison',
  })

  const folders = [...comparisons.values()].map(({ folder }) => folder)

  expect(new Set(folders).size).toBe(folders.length)
})

it('runs the comparator whole, in parts and from reused screenshots', () => {
  const workspace = fileURLToPath(new URL('../..', import.meta.url))
  const fixture = mkdtempSync(join(tmpdir(), 'screen-matrix-'))
  const contract = join(
    workspace,
    'tests/quality/native-fixtures/screen-matrix-contract.mjs',
  )
  const revision = execFileSync('git', ['rev-parse', 'HEAD'], {
    cwd: workspace,
    encoding: 'utf8',
  })

  try {
    const log = execFileSync(
      process.execPath,
      [contract, workspace, fixture, join(fixture, 'raw')],
      {
        cwd: workspace,
        encoding: 'utf8',
        env: { ...process.env, GITHUB_SHA: revision.trim() },
      },
    )

    expect(log).toContain('keeps its whole and shared contracts')
  } finally {
    rmSync(fixture, { recursive: true, force: true })
  }
}, 120_000)
