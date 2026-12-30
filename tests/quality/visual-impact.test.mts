import { describe, expect, it } from 'vitest'
import {
  changedItems,
  flattenStylesheet,
  requiredTokens,
  selectorMayMatch,
  stylesheetImpact,
} from './visual/css-impact.mjs'
import {
  analyzeImpact,
  buildDependencyMap,
  openDependencyMap,
} from './visual/dependency-map.mjs'
import { classifyTooling } from './visual/tooling-graph.mjs'

import type { ToolingIndex } from './visual/tooling-graph.d.mts'

const tokens = (...list: string[]): Set<string> => new Set(list)

describe('selector analysis', () => {
  it('extracts classes, ids, tags and attribute names', () => {
    expect(
      [
        ...requiredTokens('div.card#main > button[data-x="a b"]:hover::after'),
      ].sort(),
    ).toEqual(['attr:data-x', 'class:card', 'id:main', 'tag:button', 'tag:div'])
  })

  it('drops functional pseudo-class arguments, which only broadens the match', () => {
    expect([...requiredTokens('.a:not(.b):is(.c, .d) .e')].sort()).toEqual([
      'class:a',
      'class:e',
    ])
    expect([...requiredTokens(':root')]).toEqual([])
  })

  it('decodes escaped class names', () => {
    expect([...requiredTokens('.w-1\\/2')]).toEqual(['class:w-1/2'])
  })

  it('cannot match when one required token is absent', () => {
    const screen = tokens('class:a', 'tag:div')

    expect(selectorMayMatch('div.a', screen)).toBe(true)
    expect(selectorMayMatch('div.a .missing', screen)).toBe(false)
  })
})

describe('stylesheet diff', () => {
  const dependents = new Map([
    ['suite/market', { tokens: tokens('class:market', 'tag:div', 'tag:html') }],
    ['suite/tavern', { tokens: tokens('class:tavern', 'tag:div', 'tag:html') }],
  ])

  it('impacts only screens that can match a changed rule', () => {
    const before = '.market{color:red}.tavern{color:blue}'
    const after = '.market{color:green}.tavern{color:blue}'

    const changedStyles = stylesheetImpact(before, after, dependents)

    if (changedStyles === null) {
      throw new Error('Expected changedStyles')
    }

    expect([...changedStyles.impacted.keys()]).toEqual(['suite/market'])
  })

  it('ignores comments and formatting', () => {
    const impact = stylesheetImpact(
      '.a{color:red}',
      '/* x */\n.a {\n  color: red;\n}',
      dependents,
    )

    if (impact === null) {
      throw new Error('Expected fixture value')
    }

    expect(impact.impacted.size).toBe(0)
  })

  it('treats reordering as a change because the cascade depends on order', () => {
    const before = flattenStylesheet('.market{color:red}.tavern{color:blue}')
    const after = flattenStylesheet('.tavern{color:blue}.market{color:red}')

    expect(changedItems(before, after).length).toBeGreaterThan(0)
  })

  it('analyses rules inside media queries and nested rules', () => {
    const before = '@media (width>500px){.market{color:red}}'
    const after = '@media (width>600px){.market{color:red}}'

    const mediaChanges = stylesheetImpact(before, after, dependents)

    if (mediaChanges === null) {
      throw new Error('Expected mediaChanges')
    }

    expect([...mediaChanges.impacted.keys()]).toEqual(['suite/market'])

    const nested = stylesheetImpact(
      '.tavern{& .x{color:red}}',
      '.tavern{& .x{color:blue}}',
      dependents,
    )

    if (nested === null) {
      throw new Error('Expected fixture value')
    }

    expect(nested.impacted.size).toBe(0)
  })

  it('treats keyframes, fonts and root variables as affecting every dependent', () => {
    for (const after of [
      '@keyframes spin{to{opacity:0}}',
      '@font-face{font-family:x}',
      ':root{--gap:1px}',
    ]) {
      const globalStyles = stylesheetImpact('', after, dependents)

      if (globalStyles === null) {
        throw new Error('Expected globalStyles')
      }

      expect(globalStyles.impacted.size).toBe(2)
    }
  })

  it('refuses unparsable stylesheets', () => {
    expect(stylesheetImpact('.a{', '.a{}', dependents)).toBeNull()
  })
})

describe('impact analysis', () => {
  const inventory = { market: ['market-open'], tavern: ['tavern-open'] }
  const map = openDependencyMap(
    buildDependencyMap(
      [
        {
          suite: 'market',
          image: 'matrix-after-chromium-market-open-fr-360.png',
          files: ['web/market.css', 'web/ui/mui-runtime.mjs'],
          tokens: ['class:market'],
        },
        {
          suite: 'tavern',
          image: 'matrix-after-chromium-tavern-open-fr-360.png',
          files: ['web/tavern.css'],
          tokens: ['class:tavern'],
        },
      ],
      inventory,
    ),
  )
  const tooling = {
    full: new Set(['work/browser-tests/material-screen-matrix-e2e.mjs']),
    suitesByFile: new Map([
      ['work/browser-tests/tavern-screen-cases.mjs', ['tavern']],
    ]),
  }

  const impact = (
    ...changes: { path: string; before: string; after: string }[]
  ) => analyzeImpact({ map, changes, inventory, tooling })

  it('skips screens that never loaded a changed file', () => {
    const result = impact({ path: 'web/tavern.mjs', before: 'a', after: 'b' })

    expect([...result.screens.keys()]).toEqual([])
  })

  it('maps source changes to the bundles that screens load', () => {
    const result = impact({
      path: 'src/ui/button.mjs',
      before: 'a',
      after: 'b',
    })

    expect([...result.screens.keys()]).toEqual(['market/market-open'])
  })

  it('scopes screen-case edits to their suites and runner edits to everything', () => {
    expect([
      ...impact({
        path: 'work/browser-tests/tavern-screen-cases.mjs',
        before: 'a',
        after: 'b',
      }).screens.keys(),
    ]).toEqual(['tavern/tavern-open'])

    const full = impact({
      path: 'work/browser-tests/material-screen-matrix-e2e.mjs',
      before: 'a',
      after: 'b',
    })

    expect(full.full).toBe(true)
    expect(full.screens.size).toBe(2)
  })

  it('ignores documentation and treats new unknown screens as impacted', () => {
    expect(
      impact({ path: 'docs/a.md', before: 'a', after: 'b' }).ignored,
    ).toEqual(['docs/a.md'])

    const grown = analyzeImpact({
      map,
      changes: [],
      inventory: { ...inventory, tavern: ['tavern-open', 'tavern-new'] },
      tooling,
    })

    expect([...grown.screens.keys()]).toEqual(['tavern/tavern-new'])
  })
})

describe('tooling classification', () => {
  it('classifies tooling outside the graph', () => {
    const index: ToolingIndex = { full: new Set(), suitesByFile: new Map() }

    expect(classifyTooling('package.json', index)).toBe('full')
    expect(classifyTooling('work/browser-tests/fixture.png', index)).toBe(
      'full',
    )
    expect(classifyTooling('work/browser-tests/other-e2e.mjs', index)).toBe(
      'neutral',
    )
    expect(
      classifyTooling('mod/tum-era/content/translation/x.json', index),
    ).toEqual(['mithril-prices'])
  })
})
