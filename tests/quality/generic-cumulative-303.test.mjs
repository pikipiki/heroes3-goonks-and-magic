import { strict as assert } from 'node:assert'
import { Linter } from 'eslint'
import { format, resolveConfig } from 'prettier'
import { fileURLToPath } from 'node:url'
import config from '../../prettier.config.mjs'
import timerRule from './no-set-timeout.mjs'
import effectRule from './no-use-effect.mjs'
import { test, expect } from 'vitest'
import {
  changedItems,
  flattenStylesheet,
  requiredTokens,
  selectorMayMatch,
  stylesheetImpact,
} from './visual/css-impact.mjs'

const dependents = new Map([
  ['first', { tokens: new Set(['class:panel', 'tag:section', 'class:item']) }],
  ['second', { tokens: new Set(['class:other', 'tag:section']) }],
])

const keys = (result) => [...result.impacted.keys()]

test('selector tokens and conservative functional pseudo matching', () => {
  assert.deepEqual(
    requiredTokens(
      String.raw`section#p\61 nel.\63 ard[data-id]:is(.item\(bracket, :where(.child))`,
    ),
    new Set(['tag:section', 'id:panel', 'class:card', 'attr:data-id']),
  )
  assert.deepEqual(requiredTokens('.w-1\\/2'), new Set(['class:w-1/2']))
  assert.deepEqual(requiredTokens('section []'), new Set(['tag:section']))
  assert.deepEqual(requiredTokens('section\\'), new Set(['tag:section']))
  assert.deepEqual(requiredTokens(':root'), new Set())
  assert.equal(
    selectorMayMatch('section.panel', dependents.get('first').tokens),
    true,
  )
  assert.equal(
    selectorMayMatch('section.missing', dependents.get('first').tokens),
    false,
  )
})
test('scoped changes, formatting, invalid stylesheet and global rules', () => {
  assert.deepEqual(
    keys(
      stylesheetImpact(
        '.panel{color:red}.other{color:red}',
        '.panel{color:blue}.other{color:red}',
        dependents,
      ),
    ),
    ['first'],
  )
  assert.equal(
    stylesheetImpact(
      '.panel{color:red}',
      '/* x */ .panel { color: red; }',
      dependents,
    ).changedRules,
    0,
  )
  assert.equal(stylesheetImpact('.panel{', '.panel{}', dependents), null)

  for (const css of [
    '@keyframes spin{to{opacity:0}}',
    '@font-face{font-family:x}',
    ':root{--gap:1px}',
    '@import url("x.css");',
    'color: red;',
  ])
    assert.equal(stylesheetImpact('', css, dependents).impacted.size, 2)

  assert.deepEqual(
    keys(
      stylesheetImpact(
        '.panel{ @media (width > 20px){color:red}}',
        '.panel{@media (width > 20px){color:blue !important}}',
        dependents,
      ),
    ),
    ['first'],
  )
  assert.deepEqual(
    keys(
      stylesheetImpact(
        '.panel{@starting-style{opacity:0}}',
        '.panel{@starting-style{opacity:.5}}',
        dependents,
      ),
    ),
    ['first'],
  )
  assert.deepEqual(
    keys(
      stylesheetImpact(
        '.panel{& .missing{color:red}}',
        '.panel{& .missing{color:blue}}',
        dependents,
      ),
    ),
    [],
  )
  assert.deepEqual(
    keys(stylesheetImpact('color:red;', 'color:blue !important;', dependents)),
    ['first', 'second'],
  )
})
test('sequence diff handles unchanged prefix/suffix, reorder, insertion and deletion', () => {
  const beforeItems = flattenStylesheet(
    '.a{color:red}.b{color:blue}.c{color:green}',
  )
  const afterItems = flattenStylesheet(
    '.a{color:red}.d{color:yellow !important}.c{color:green}',
  )

  assert.equal(changedItems(beforeItems, afterItems).length, 2)
  assert.equal(changedItems(beforeItems, beforeItems).length, 0)
  assert.equal(changedItems([], beforeItems).length, 3)
  assert.equal(changedItems(beforeItems, []).length, 3)
  assert.equal(
    changedItems(beforeItems, [beforeItems[2], beforeItems[0], beforeItems[1]])
      .length,
    2,
  )
  assert.equal(
    changedItems(beforeItems, [beforeItems[1], beforeItems[2], beforeItems[0]])
      .length,
    2,
  )
  assert.deepEqual(
    keys(
      stylesheetImpact(
        '.panel,.other{color:red}',
        '.panel,.other{color:blue}',
        dependents,
      ),
    ),
    ['first', 'second'],
  )
})
test('edge cases for namespace selectors, empty and blockless at-rules and sequence ends', () => {
  assert.deepEqual(
    requiredTokens('svg|a[ns|data-value]'),
    new Set(['tag:a', 'attr:data-value']),
  )
  assert.equal(flattenStylesheet('@media screen;').length, 1)
  assert.equal(flattenStylesheet('.panel{}').length, 1)
  assert.deepEqual(
    keys(
      stylesheetImpact(
        '.panel{color:red}',
        '.panel{color:red!important}',
        dependents,
      ),
    ),
    ['first'],
  )
  assert.deepEqual(
    changedItems(
      [{ signature: 'a' }, { signature: 'b' }],
      [{ signature: 'a' }],
    ),
    [{ signature: 'b' }],
  )
  assert.deepEqual(
    changedItems(
      [{ signature: 'a' }],
      [{ signature: 'a' }, { signature: 'b' }],
    ),
    [{ signature: 'b' }],
  )
  assert.equal(
    changedItems(
      [{ signature: 'z' }, { signature: 'a' }, { signature: 'b' }],
      [{ signature: 'a' }, { signature: 'b' }],
    ).length,
    1,
  )
  assert.equal(
    changedItems(
      [{ signature: 'a' }, { signature: 'b' }],
      [{ signature: 'z' }, { signature: 'a' }, { signature: 'b' }],
    ).length,
    1,
  )
})

const violations = (rule, source) =>
  new Linter()
    .verify(source, [
      {
        languageOptions: { ecmaVersion: 'latest', sourceType: 'module' },
        plugins: { probe: { rules: { restricted: rule } } },
        rules: { 'probe/restricted': 'error' },
      },
    ])
    .map(({ ruleId, messageId }) => ({ ruleId, messageId }))

test('generic policies reject forbidden identifiers and permit unrelated actions', () => {
  const violation = [{ ruleId: 'probe/restricted', messageId: 'restricted' }]

  for (const [rule, name, permitted] of [
    [timerRule, 'setTimeout', 'queueMicrotask(() => {})'],
    [effectRule, 'useEffect', 'useMemo(() => 1, [])'],
  ]) {
    expect(violations(rule, `${name}(() => {})`)).toEqual(violation)
    expect(violations(rule, `globalThis['${name}'](() => {})`)).toEqual(
      violation,
    )
    expect(violations(rule, permitted)).toEqual([])
    expect(violations(rule, `const label = '${name}'`)).toEqual([])
  }
})

test('Prettier discovers and applies the exact public generic configuration', async () => {
  expect(config).toEqual({
    semi: false,
    singleQuote: true,
    trailingComma: 'all',
    printWidth: 80,
  })
  expect(
    await resolveConfig(
      fileURLToPath(new URL('../../sample.ts', import.meta.url)),
    ),
  ).toEqual(config)
  expect(
    await format('const x = "a";\n', { ...config, parser: 'typescript' }),
  ).toBe("const x = 'a'\n")
})
