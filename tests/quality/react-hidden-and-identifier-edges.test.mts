import { Linter } from 'eslint'
import { expect, it } from 'vitest'
import type { Rule } from 'eslint'
import reactUiRule from './no-hidden-react-ui.mjs'
import { restrictIdentifier } from './restrict-identifier.mts'

function check(
  rule: Rule.RuleModule,
  source: string,
  messageId: string,
  count: number,
): void {
  const ruleId = 'probe/restriction'
  const diagnostics = new Linter().verify(
    source,
    {
      files: ['**/*.jsx'],
      languageOptions: {
        ecmaVersion: 'latest',
        sourceType: 'module',
        parserOptions: { ecmaFeatures: { jsx: true } },
      },
      plugins: { probe: { rules: { restriction: rule } } },
      rules: { [ruleId]: 'error' },
    },
    { filename: 'probe.jsx' },
  )

  expect(diagnostics).toEqual(
    Array.from({ length: count }, (): unknown =>
      expect.objectContaining({ ruleId, messageId }),
    ),
  )
}

it.each([
  ['const panel = <Box hidden />;', 1],
  ['const panel = <Box hidden={true} />;', 1],
  ['const panel = <Box hidden={false} />;', 0],
  ['const panel = <Box hidden={unknown} />;', 1],
  ['const panel = <Box sx={{display: true ? "none" : "flex"}} />;', 1],
  ['const panel = <Box sx={{display: {xs: "flex", md: "none"}}} />;', 1],
  ['const panel = <Box sx={{display: {xs: "flex", md: "grid"}}} />;', 0],
  ['const panel = <Box style={{visibility: "visible"}} />;', 0],
  ['const style = {display: "none"}; const panel = <Box sx={style} />;', 1],
  ['const style = {display: "flex"}; const panel = <Box style={style} />;', 0],
  [
    'const style = {display: "none"}; const panel = <Box sx={{...style}} />;',
    1,
  ],
  [
    'const style = {display: "flex"}; const panel = <Box sx={{...style}} />;',
    0,
  ],
])(
  'characterizes React attribute and responsive visibility: %s',
  (source, count) => {
    check(reactUiRule, source, 'hide', count)
  },
)

const restriction = restrictIdentifier(
  'blockedAction',
  'Use the supported action.',
)

it.each([
  ['import { "blockedAction" as operation } from "library";', 1],
  ['import { "publicAction" as operation } from "library";', 0],
  ['export { "blockedAction" as operation } from "library";', 1],
  ['export { "publicAction" as "blockedAction" } from "library";', 1],
  ['export { "publicAction" as "visibleAction" } from "library";', 0],
])(
  'characterizes literal import and export public names: %s',
  (source, count) => {
    check(restriction, source, 'restricted', count)
  },
)
