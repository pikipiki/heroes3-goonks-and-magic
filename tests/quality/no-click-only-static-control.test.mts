import { fileURLToPath } from 'node:url'
import typescriptParser from '@typescript-eslint/parser'
import { TSESLint } from '@typescript-eslint/utils'
import { ESLint } from 'eslint'
import { expect, it } from 'vitest'
import { noClickOnlyStaticControl } from './no-click-only-static-control.mts'

const ROOT = fileURLToPath(new URL('../..', import.meta.url))
const ESLINT = new ESLint({
  cwd: ROOT,
  overrideConfigFile: fileURLToPath(
    new URL('./eslint.config.mjs', import.meta.url),
  ),
})
const FILE = 'src/components/map/TownTile/TownTile.stories.tsx'
const RULE = 'goonk/no-click-only-static-control'

const LINTER = new TSESLint.Linter({ cwd: ROOT })
const CONFIGURATION: TSESLint.FlatConfig.ConfigArray = [
  {
    files: ['**/*.tsx'],
    languageOptions: {
      parser: typescriptParser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    plugins: {
      goonk: {
        rules: { 'no-click-only-static-control': noClickOnlyStaticControl },
      },
    },
    rules: { [RULE]: 'error' },
  },
]

function diagnostics(source: string): (string | null)[] {
  const messages = LINTER.verify(source, CONFIGURATION, FILE)

  return messages.map(({ ruleId }) => ruleId)
}

it('registers the rule with the other UI checks', async () => {
  const results = await ESLINT.lintText('<div onClick={choose} />', {
    filePath: FILE,
  })
  const rules = results.flatMap(({ messages }) =>
    messages.map(({ ruleId }) => ruleId),
  )

  expect(rules).toEqual([RULE])
})

it.each([
  ['a div with a named action', '<div onClick={openTown}>Town</div>'],
  [
    'a span calling a command',
    '<span onClick={() => actions.open()}>Town</span>',
  ],
  [
    'a handler which stops bubbling and then changes the view',
    '<div onClick={(event) => { event.stopPropagation(); openTown() }} />',
  ],
  [
    'a click and a missing keyboard callback',
    '<div onClick={openTown} onKeyDown={undefined} role="button" tabIndex={0} />',
  ],
  [
    'a statically bound MUI Box alias',
    'import { Box as Tile } from "../../../ui/components.mjs"; <Tile component={"span"} onClick={openTown} />',
  ],
  ['a class action method', '<div onClick={actions.open} />'],
  [
    'a static MUI member component',
    'import * as Material from "@mui/material"; <Material.Box component="span" onClick={choose} />',
  ],
  [
    'a nested action receiver',
    '<span onClick={() => controller.actions.open()} />',
  ],
  [
    'a handler invoked by an immediately returned callback',
    '<span onClick={() => chooseHandler()()} />',
  ],
  ['an assignment', '<span onClick={() => current = active} />'],
  ['an increment', '<span onClick={() => count++} />'],
  ['a guarded action', '<span onClick={() => ready && advance()} />'],
  [
    'a conditional handler body',
    '<span onClick={() => ready ? open() : close()} />',
  ],
  ['an optional call', '<span onClick={() => actions?.open()} />'],
  [
    'a statement with a return',
    '<span onClick={function eventHandler() { return open() }} />',
  ],
  [
    'a short sequence',
    '<span onClick={(event) => (event.stopPropagation(), open())} />',
  ],
  [
    'a handler with an alternate action',
    '<span onClick={(event) => { if (previous) { event.stopPropagation() } else { open() } }} />',
  ],
  ['an action with a computed method', '<span onClick={actions["open"]} />'],
  ['a numerically indexed callback', '<span onClick={actions[0]} />'],
  [
    'an early return followed by activation',
    '<span onClick={() => { if (!ready) return; open() }} />',
  ],
  [
    'activation on the left of a short circuit',
    '<span onClick={() => open() || retry()} />',
  ],
  ['another dynamic method', '<span onClick={actions[method]} />'],
  [
    'a const function reference',
    'const choose = function chooseTown() { open() }; <span onClick={choose} />',
  ],
  [
    'a function declaration reference',
    'function choose() { open() }; <span onClick={choose} />',
  ],
  [
    'an unknown mutable variable',
    'let choose = action; <span onClick={choose} />',
  ],
  [
    'a non-callback constant',
    'const choose = action; <span onClick={choose} />',
  ],
  [
    'a known inactive key handler',
    '<span onKeyDown={null} onClick={choose} />',
  ],
  [
    'a direct guard followed by an action',
    '<span onClick={() => { stopPropagation(); choose() }} />',
  ],
  [
    'a keyboard handler that just guards the event',
    '<span onClick={choose} onKeyDown={(event) => event.stopPropagation()} />',
  ],
])('reports %s', (_case, source) => {
  expect(diagnostics(source)).toEqual([RULE])
})

it.each([
  ['a native button', '<button onClick={openTown}>Town</button>'],
  [
    'a keyboard callback',
    '<div onClick={openTown} onKeyDown={keyboardOpen} role="button" tabIndex={0} />',
  ],
  ['a mouse boundary', '<div onClick={(event) => event.stopPropagation()} />'],
  [
    'a local event boundary',
    'function guard(event) { event.stopPropagation(); event.preventDefault() }; <span onClick={guard} />',
  ],
  [
    'debug logging only',
    'const note = () => console.log("town"); <div onClick={note} />',
  ],
  [
    'a dynamic tag',
    'import { Box } from "@mui/material"; <Box component={kind} onClick={openTown} />',
  ],
  [
    'an unknown polymorphic element',
    '<Tile component="div" onClick={openTown} />',
  ],
  [
    'a shadowed import name',
    'import { Box } from "@mui/material"; function fixture(Box) { return <Box component="span" onClick={openTown} /> }',
  ],
  ['unresolved spread props', '<div {...keyboardProps} onClick={openTown} />'],
  ['a null callback', '<span onClick={null} />'],
  ['an undefined callback', '<span onClick={undefined} />'],
  [
    'an event method without an action',
    '<span onClick={event.stopPropagation} />',
  ],
  ['a computed guard', '<span onClick={() => event["preventDefault"]()} />'],
  ['an event guard function', '<span onClick={stopPropagation} />'],
  ['a no-op callback', '<span onClick={() => {}} />'],
  [
    'an optional action that only guards propagation',
    '<span onClick={() => event.stopPropagation?.()} />',
  ],
  [
    'a tag override that is already an action',
    'import { Box } from "@mui/material"; <Box component="button" onClick={openTown} />',
  ],
  ['an unrelated tag', '<main onClick={choose} />'],
  ['a known static tag without a click', '<div />'],
  [
    'a key callback expression',
    '<span onKeyUp={() => choose()} onClick={choose} />',
  ],
])('leaves %s to the runtime checks', (_case, source) => {
  expect(diagnostics(source)).toEqual([])
})
