import { describe, expect, it } from 'vitest'
import { classifyTooling } from './visual/tooling-graph.mjs'

function makeIndex({ full = [], suitesByFile = {} } = {}) {
  return {
    full: new Set(full),
    suitesByFile: new Map(
      Object.entries(suitesByFile).map(([path, suites]) => [path, [...suites]]),
    ),
  }
}

const empty = makeIndex()

describe('classifyTooling', () => {
  it('returns full for paths in the full set before any scoped mapping', () => {
    const index = makeIndex({
      full: ['work/browser-tests/material-screen-cases.mjs'],
      suitesByFile: {
        'work/browser-tests/material-screen-cases.mjs': ['scoped-suite'],
      },
    })
    expect(
      classifyTooling('work/browser-tests/material-screen-cases.mjs', index),
    ).toBe('full')
  })

  it('returns the scoped suite list as-is for mapped paths', () => {
    const index = makeIndex({
      suitesByFile: {
        'work/browser-tests/screen-cases.mjs': ['suite-b', 'suite-a'],
        'work/browser-tests/helper.mjs': ['suite-a'],
      },
    })
    expect(
      classifyTooling('work/browser-tests/screen-cases.mjs', index),
    ).toEqual(['suite-b', 'suite-a'])
    expect(classifyTooling('work/browser-tests/helper.mjs', index)).toEqual([
      'suite-a',
    ])
  })

  it('classifies configured external prefixes when not covered by the index', () => {
    expect(
      classifyTooling(
        'mod/tum-era/content/translation/mithril-prices/index.txt',
        empty,
      ),
    ).toEqual(['mithril-prices'])
    expect(
      classifyTooling(
        'mod/wake-of-gods/Mods/mapSupport/Content/campaign-media/a.png',
        empty,
      ),
    ).toEqual(['campaign-media'])
  })

  it('returns full for build UI and quality package manifests', () => {
    expect(classifyTooling('scripts/build-ui/index.mjs', empty)).toBe('full')
    expect(classifyTooling('scripts/build-ui', empty)).toBe('full')
    expect(classifyTooling('package.json', empty)).toBe('full')
    expect(classifyTooling('package-lock.json', empty)).toBe('full')
    expect(classifyTooling('tests/quality/package.json', empty)).toBe('full')
    expect(classifyTooling('tests/quality/package-lock.json', empty)).toBe(
      'full',
    )
  })

  it('returns full for non-JS browser-test data and neutral otherwise', () => {
    expect(
      classifyTooling('work/browser-tests/fixtures/screen.json', empty),
    ).toBe('full')
    expect(classifyTooling('work/browser-tests/image.png', empty)).toBe('full')
    expect(classifyTooling('work/browser-tests/runner.mjs', empty)).toBe(
      'neutral',
    )
    expect(classifyTooling('tests/quality/other.mjs', empty)).toBe('neutral')
    expect(classifyTooling('scripts/other.mjs', empty)).toBe('neutral')
    expect(classifyTooling('README.md', empty)).toBe('neutral')
  })

  it('keeps index priority over external prefixes and full fallbacks', () => {
    const index = makeIndex({
      suitesByFile: {
        'mod/tum-era/content/translation/mithril-prices/x.txt': [
          'custom-suite',
        ],
      },
    })
    expect(
      classifyTooling(
        'mod/tum-era/content/translation/mithril-prices/x.txt',
        index,
      ),
    ).toEqual(['custom-suite'])
    expect(
      classifyTooling(
        'mod/tum-era/content/translation/mithril-prices/y.txt',
        index,
      ),
    ).toEqual(['mithril-prices'])
  })
})

it('invalidates every capture on lock or workspace changes in each pnpm project', () => {
  for (const prefix of ['', 'tests/quality/', 'work/browser-tests/']) {
    for (const file of ['pnpm-lock.yaml', 'pnpm-workspace.yaml']) {
      expect(classifyTooling(`${prefix}${file}`, empty)).toBe('full')
    }
  }
  expect(classifyTooling('pnpm-workspace.txt', empty)).toBe('neutral')
})
