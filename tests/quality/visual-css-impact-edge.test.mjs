import { expect, test } from 'vitest'
import {
  changedItems,
  flattenStylesheet,
  requiredTokens,
  stylesheetImpact,
} from './visual/css-impact.mjs'

function dependentScreens() {
  return new Map([
    ['visible/one', { tokens: new Set(['class:panel']) }],
    ['visible/two', { tokens: new Set(['class:other']) }],
  ])
}

test('decodes hexadecimal identifiers and skips nested and escaped pseudo arguments', () => {
  const selector = String.raw`section#p\61 nel.\63 ard[data-id]:is(.item\(bracket, :where(.child))`
  expect(requiredTokens(selector)).toEqual(
    new Set(['tag:section', 'id:panel', 'class:card', 'attr:data-id']),
  )
})

test('does not invent attribute tokens or crash on incomplete selector text', () => {
  expect(requiredTokens('section []')).toEqual(new Set(['tag:section']))
  expect(requiredTokens('section\\')).toEqual(new Set(['tag:section']))
})

test('preserves declarations inside nested media rules and tracks important changes', () => {
  const before = '.panel { @media (width > 20px) { color: red } }'
  const after = '.panel { @media (width > 20px) { color: blue !important } }'
  expect(flattenStylesheet(after)).toEqual([
    {
      signature: '>.panel{}',
      global: false,
      selectors: ['.panel'],
      parents: [],
    },
    {
      signature: '>.panel@media (width > 20px)|decl color:blue!',
      global: false,
      selectors: [['.panel']],
      parents: [['.panel']],
    },
  ])
  const result = stylesheetImpact(before, after, dependentScreens())
  expect(result.changedRules).toBe(2)
  expect([...result.impacted.keys()]).toEqual(['visible/one'])
  expect(result.impacted.get('visible/one')).toContain(
    '>.panel@media (width > 20px)|decl color:blue!',
  )
})

test('retains a global fallback for declarations parsed without selectors', () => {
  // PostCSS accepts a declaration fragment. A fragment may come from an
  // incomplete edit, so its changed declarations must be treated conservatively.
  const before = 'color: red;'
  const after = 'color: blue !important;'
  expect(flattenStylesheet(after)).toEqual([
    {
      signature: '|decl color:blue!',
      global: true,
      selectors: [],
      parents: [],
    },
  ])
  expect([
    ...stylesheetImpact(before, after, dependentScreens()).impacted.keys(),
  ]).toEqual(['visible/one', 'visible/two'])
})

test('treats a nested starting-style as scoped and a stylesheet import as global', () => {
  const before = '.panel { @starting-style { opacity: 0 } }'
  const after = '.panel { @starting-style { opacity: 0.5 } }'
  expect([
    ...stylesheetImpact(before, after, dependentScreens()).impacted.keys(),
  ]).toEqual(['visible/one'])
  expect(flattenStylesheet('@import url("new.css");')).toEqual([
    {
      signature: '@import url("new.css"){}',
      global: true,
      selectors: [],
      parents: [],
    },
  ])
  expect([
    ...stylesheetImpact(
      '@import url("old.css");',
      '@import url("new.css");',
      dependentScreens(),
    ).impacted.keys(),
  ]).toEqual(['visible/one', 'visible/two'])
})

test('handles important declarations in ordinary rules and keeps unchanged rules out of differences', () => {
  const before = flattenStylesheet('.a { color: red } .b { color: blue }')
  const after = flattenStylesheet(
    '.c { color: green !important } .a { color: red }',
  )
  expect(changedItems(before, after).map((item) => item.signature)).toEqual([
    '>.c{color:green!}',
    '>.b{color:blue}',
  ])
})
