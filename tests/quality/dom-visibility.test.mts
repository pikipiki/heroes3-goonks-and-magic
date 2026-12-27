import { expect, test } from 'vitest'
import { additionalHiddenDeclarations } from './dom-visibility.mjs'

const filename = 'web/controls.css'

test('preserves a historical rule when other declarations change', () => {
  const before = '@layer controls { .panel { display: none; } }'
  const after =
    '@layer controls { .panel { display: none; color: red; } .other { display: grid; } }'

  expect(additionalHiddenDeclarations(before, after, filename)).toEqual([])
})

test('reports new hidden declarations across responsive conditions', () => {
  const previous = '.hero-slot { display: none; }'
  const current = `@media (orientation: portrait) {
    .hero-slot { display: NONE; }
    .hero-art { visibility: hidden; }
    .hero-controls { content-visibility: hidden; }
  }`
  const findings = additionalHiddenDeclarations(previous, current, filename)

  expect(
    findings.map(({ property }: { property: string }) => property),
  ).toEqual([
    'display: none',
    'visibility: hidden',
    'content-visibility: hidden',
  ])
  expect(findings[0]).toMatchObject({
    scope: '@media (orientation: portrait) › .hero-slot',
    line: 2,
  })
})

test('rejects adding a second copy of an existing hide rule', () => {
  const before = '.hero-slot { display: none; }'

  expect(
    additionalHiddenDeclarations(before, before + before, filename),
  ).toHaveLength(1)
})

test('allows redundant hiding to be removed at the source', () => {
  expect(
    additionalHiddenDeclarations('.hero-slot { display: none; }', '', filename),
  ).toEqual([])
})

test('accepts a hiding rule whose selectors only shrink', () => {
  const before = `.menu, .hint, #app[data-mode="a,b"]:is([data-mode=map], [data-mode=town]) > :is(.title, .brand, .tools) { display: none; }`
  const after = `.hint { display: none; }
  #app[data-mode="a,b"][data-mode=town] > :is(.brand) { display: none; }
  #app[data-mode="a,b"]:is([data-mode=map], [data-mode=town]) > .tools { display: none; }`

  expect(additionalHiddenDeclarations(before, after, filename)).toEqual([])
})

test.each([
  ['a new target', '.menu, .other { display: none; }'],
  ['a wider scope', ':is(.menu, .menu *) { display: none; }'],
  ['another property', '.menu { visibility: hidden; }'],
  ['another condition', '@media (width > 1px) { .menu { display: none; } }'],
  [
    'a repeated rule',
    '.menu, .hint { display: none; } .menu, .hint { display: none; }',
  ],
])('reports %s next to an existing hiding rule', (_label, after) => {
  const before = '.menu, .hint { display: none; }'

  expect(additionalHiddenDeclarations(before, after, filename)).toHaveLength(1)
})
