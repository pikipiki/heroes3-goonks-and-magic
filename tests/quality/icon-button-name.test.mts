import typescriptParser from '@typescript-eslint/parser'
import { fileURLToPath } from 'node:url'
import { ESLint } from 'eslint'
import { TSESLint } from '@typescript-eslint/utils'
import { expect, it } from 'vitest'
import { iconButtonName } from './icon-button-name.mts'

const ROOT = fileURLToPath(new URL('../..', import.meta.url))
const FILE = fileURLToPath(
  new URL(
    '../../src/components/layout/IconButton.stories.tsx',
    import.meta.url,
  ),
)
const RULE = 'goonk/icon-button-name'
const FROM_FACADE =
  "import { IconButton, Tooltip, SvgIcon, Toolbar } from '../../ui/components.mjs'"
const LINTER = new TSESLint.Linter({ cwd: ROOT })
const CONFIGURATION: TSESLint.FlatConfig.ConfigArray = [
  {
    files: ['**/*.tsx'],
    languageOptions: {
      parser: typescriptParser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    plugins: { goonk: { rules: { 'icon-button-name': iconButtonName } } },
    rules: { [RULE]: 'error' },
  },
]

function diagnostics(imports: string, snippet: string): (string | null)[] {
  const source = imports + '\n' + snippet
  const messages = LINTER.verify(source, CONFIGURATION, FILE)

  return messages.map(({ ruleId }) => ruleId)
}

it('registers the icon rule with the other UI checks', async () => {
  const eslint = new ESLint({
    cwd: ROOT,
    overrideConfigFile: fileURLToPath(
      new URL('./eslint.config.mjs', import.meta.url),
    ),
  })
  const results = await eslint.lintText(FROM_FACADE + '\n<IconButton />', {
    filePath: FILE,
  })

  const rules = results.flatMap(({ messages }) =>
    messages.map(({ ruleId }) => ruleId),
  )

  expect(rules).toEqual([RULE])
})

it.each([
  ['a self-closing button', FROM_FACADE, '<IconButton />'],
  [
    'an icon button under the stock toolbar',
    FROM_FACADE,
    '<Toolbar><IconButton /></Toolbar>',
  ],
  ['an empty fragment', FROM_FACADE, '<IconButton><>  </></IconButton>'],
  [
    'an SVG with geometry only',
    FROM_FACADE,
    '<IconButton><svg><path d="M1 1" /></svg></IconButton>',
  ],
  [
    'a hidden SVG next to a blank expression',
    FROM_FACADE,
    '<IconButton><svg aria-hidden><title>Hidden</title></svg>{null}</IconButton>',
  ],
  [
    'the stock SvgIcon without titleAccess',
    FROM_FACADE,
    '<IconButton><SvgIcon><path /></SvgIcon></IconButton>',
  ],
  [
    'an image with intentionally empty alt text',
    FROM_FACADE,
    '<IconButton><img alt="" src="close.png" /></IconButton>',
  ],
  [
    'an aria-label that contains only spaces',
    FROM_FACADE,
    '<IconButton aria-label=" " />',
  ],
  [
    'a description without a name',
    FROM_FACADE,
    '<IconButton aria-describedby="details" aria-description="Close" />',
  ],
  [
    'a Tooltip with an empty title',
    FROM_FACADE,
    '<Tooltip title=""><IconButton /></Tooltip>',
  ],
  [
    'a renamed shared import',
    "import { IconButton as CloseControl } from '../../ui/components.mjs'",
    '<CloseControl />',
  ],
  [
    'a direct MUI import',
    "import CloseControl from '@mui/material/IconButton'",
    '<CloseControl />',
  ],
  [
    'a MUI namespace import',
    "import * as Material from '@mui/material'",
    '<Material.IconButton />',
  ],
  [
    'a tooltip limited to a description',
    FROM_FACADE,
    '<Tooltip title="Close" describeChild><IconButton /></Tooltip>',
  ],
  [
    'an explicitly visible empty button',
    FROM_FACADE,
    '<IconButton aria-hidden={false} />',
  ],
  [
    'an image with an empty string expression',
    FROM_FACADE,
    "<IconButton><img alt={''} /></IconButton>",
  ],
  [
    'an empty comment child',
    FROM_FACADE,
    '<IconButton>{/* no visible child */}</IconButton>',
  ],
  [
    'a wrapper that does not label the child',
    FROM_FACADE,
    '<div><IconButton /></div>',
  ],
  ['an undefined label', FROM_FACADE, '<IconButton aria-label={undefined} />'],
  ['an unvalued label', FROM_FACADE, '<IconButton aria-label />'],
  [
    'a namespaced marker without a label',
    FROM_FACADE,
    '<IconButton trace:origin="fixture" />',
  ],
  [
    'a tooltip explicitly limited to a description',
    FROM_FACADE,
    '<Tooltip title="Close" describeChild={true}><IconButton /></Tooltip>',
  ],
])('reports %s', (_case, imports, snippet) => {
  expect(diagnostics(imports, snippet)).toEqual([RULE])
})

it.each([
  ['a textual name', FROM_FACADE, '<IconButton aria-label="Close" />'],
  [
    'a label reference',
    FROM_FACADE,
    '<IconButton aria-labelledby="heading" />',
  ],
  ['a native title fallback', FROM_FACADE, '<IconButton title="Close" />'],
  [
    'static visible text',
    FROM_FACADE,
    '<IconButton><span>Close</span></IconButton>',
  ],
  [
    'static string expression',
    FROM_FACADE,
    "<IconButton>{'Close'}</IconButton>",
  ],
  [
    'a named image',
    FROM_FACADE,
    '<IconButton><img alt="Close" src="close.png" /></IconButton>',
  ],
  [
    'a named SvgIcon',
    FROM_FACADE,
    '<IconButton><SvgIcon titleAccess="Close"><path /></SvgIcon></IconButton>',
  ],
  [
    'a wrapping MUI Tooltip that supplies the name',
    FROM_FACADE,
    '<Tooltip title="Close"><IconButton /></Tooltip>',
  ],
  [
    'a native enclosing label',
    FROM_FACADE,
    '<label>Close<IconButton /></label>',
  ],
  ['a hidden ancestor', FROM_FACADE, '<span hidden><IconButton /></span>'],
  [
    'an element outside the accessibility tree via a string attribute',
    FROM_FACADE,
    '<IconButton aria-hidden="true" />',
  ],
  [
    'a supported descendant receiving unresolved props',
    FROM_FACADE,
    '<IconButton><span {...labelProps} /></IconButton>',
  ],
  [
    'a supported descendant with its own accessible name',
    FROM_FACADE,
    '<IconButton><svg aria-label="Close" /></IconButton>',
  ],
  [
    'an image with an unresolved accessible name',
    FROM_FACADE,
    '<IconButton><img alt={label} /></IconButton>',
  ],
  [
    'an image evaluated by the independent alternative-text rule',
    FROM_FACADE,
    '<IconButton><img src="close.png" /></IconButton>',
  ],
  [
    'a label supplied by a member expression',
    FROM_FACADE,
    '<IconButton aria-label={labels.close} />',
  ],
  [
    'an unknown wrapper that may clone its child',
    FROM_FACADE,
    '<CustomTooltip><IconButton /></CustomTooltip>',
  ],
  [
    'a masking aria-label expression',
    FROM_FACADE,
    '<IconButton aria-label={currentLabel} />',
  ],
  ['a spread from an unknown source', FROM_FACADE, '<IconButton {...props} />'],
  [
    'a polymorphic root',
    FROM_FACADE,
    '<IconButton component={CustomButton} />',
  ],
  ['an unknown child', FROM_FACADE, '<IconButton><CloseGlyph /></IconButton>'],
  [
    'an element outside the accessibility tree',
    FROM_FACADE,
    '<IconButton aria-hidden={true} />',
  ],
  [
    'an unrelated same-name import',
    "import { IconButton } from './other-button'",
    '<IconButton />',
  ],
  [
    'a lexical shadow of the shared import',
    FROM_FACADE,
    'function render(IconButton) { return <IconButton /> }',
  ],
  ['a numeric label', FROM_FACADE, '<IconButton>{1}</IconButton>'],
  [
    'an explicit children property',
    FROM_FACADE,
    '<IconButton children="Close" />',
  ],
  [
    'an SVG title',
    FROM_FACADE,
    '<IconButton><svg><title>Close</title></svg></IconButton>',
  ],
  [
    'a potentially hidden button',
    FROM_FACADE,
    '<IconButton aria-hidden={concealed} />',
  ],
  [
    'a wrapper that is hidden',
    FROM_FACADE,
    '<Toolbar hidden><IconButton /></Toolbar>',
  ],
  [
    'a tooltip with dynamic props',
    FROM_FACADE,
    '<Tooltip {...tooltip}><IconButton /></Tooltip>',
  ],
  [
    'a tooltip with announce-as-name enabled',
    FROM_FACADE,
    '<Tooltip title="Close" describeChild={false}><IconButton /></Tooltip>',
  ],
  [
    'an until-found hidden ancestor',
    FROM_FACADE,
    '<span hidden="until-found"><IconButton /></span>',
  ],
])('defers or accepts %s', (_case, imports, snippet) => {
  expect(diagnostics(imports, snippet)).toEqual([])
})
