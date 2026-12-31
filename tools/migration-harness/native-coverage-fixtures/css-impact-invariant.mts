import { strict as assert } from 'node:assert'
import postcss from 'postcss'
import * as baseline from './tests/quality/visual/css-impact-baseline.mjs'
import * as candidate from './tests/quality/visual/css-impact.mjs'
const samples = [
  '',
  '.panel{}',
  '.panel{color:red!important}',
  '/* x */ .panel{color:red}',
  'color:red;',
  '@media screen;',
  '@media (width > 20px){.panel{color:red}}',
  '.panel{& .item{color:blue}}',
  '.panel{@starting-style{opacity:0}}',
  '@import url("x.css");',
  '@font-face{font-family:x}',
  '@keyframes spin{to{opacity:0}}',
  ':root{--gap:1px}',
  'section.panel[data-x]{color:blue}',
  '@supports (display:grid){.panel{display:grid}}',
  '@layer foo{.panel{display:grid}}',
]
let containers = 0
for (const css of samples) {
  const root = postcss.parse(css)
  assert.ok(Array.isArray(root.nodes))
  containers++
  root.walk((node) =>
    assert.ok(['comment', 'decl', 'rule', 'atrule'].includes(node.type)),
  )
  root.walkRules((node) => {
    assert.ok(Array.isArray(node.nodes))
    containers++
  })
  root.walkAtRules((node) => {
    if (node.nodes) {
      assert.ok(Array.isArray(node.nodes))
      containers++
    }
  })
  assert.deepEqual(
    candidate.flattenStylesheet(css),
    baseline.flattenStylesheet(css),
  )
}
const deps = new Map([
  [
    'first',
    {
      tokens: new Set([
        'class:panel',
        'tag:section',
        'class:item',
        'attr:data-x',
      ]),
    },
  ],
  ['second', { tokens: new Set(['class:other', 'tag:section']) }],
])
for (const before of [...samples, '.panel{'])
  for (const after of [...samples, '.panel{'])
    assert.deepEqual(
      candidate.stylesheetImpact(before, after, deps),
      baseline.stylesheetImpact(before, after, deps),
    )
console.log(
  'CSS_PARSER_INVARIANT',
  JSON.stringify({
    containers,
    samples: samples.length,
    comparisons: (samples.length + 1) ** 2,
    postcss: postcss().version,
    scope: 'empirical valid parser outputs, not universal proof',
  }),
)
