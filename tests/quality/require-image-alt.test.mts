import { fileURLToPath } from 'node:url'
import typescriptParser from '@typescript-eslint/parser'
import { TSESLint } from '@typescript-eslint/utils'
import { ESLint } from 'eslint'
import { expect, it } from 'vitest'
import { requireImageAlt } from './require-image-alt.mts'

const ROOT = fileURLToPath(new URL('../..', import.meta.url))
const ESLINT = new ESLint({
  cwd: ROOT,
  overrideConfigFile: fileURLToPath(
    new URL('./eslint.config.mjs', import.meta.url),
  ),
})
const FILE = 'src/components/Scene/Scene.stories.tsx'
const RULE = 'goonk/require-image-alt'
const FROM_FACADE = "import { Box } from '../../ui/components.mjs'\n"

const LINTER = new TSESLint.Linter({ cwd: ROOT })
const CONFIGURATION: TSESLint.FlatConfig.ConfigArray = [
  {
    files: ['**/*.tsx'],
    languageOptions: {
      parser: typescriptParser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    plugins: { goonk: { rules: { 'require-image-alt': requireImageAlt } } },
    rules: { [RULE]: 'error' },
  },
]

function diagnostics(source: string): (string | null)[] {
  const messages = LINTER.verify(source, CONFIGURATION, FILE)

  return messages.map(({ ruleId }) => ruleId)
}

it('registers the rule with the other UI checks', async () => {
  const results = await ESLINT.lintText('<img />', { filePath: FILE })
  const rules = results.flatMap(({ messages }) =>
    messages.map(({ ruleId }) => ruleId),
  )

  expect(rules).toEqual([RULE])
})

it.each([
  '<img src={picture} />',
  '<img aria-label="Map" />',
  '<img {...pictureProps} />',
  '<img alt />',
  '<img alt={null} />',
  '<img alt={undefined} />',
  '<img alt={void 0} />',
  '<img alt={-amount} />',
  FROM_FACADE + '<Box component="img" src={picture} />',
  FROM_FACADE + "<Box component={'img'} />",
  FROM_FACADE + '<Box component={`img`} />',
  'import Tile from "@mui/material/Box"; <Tile component="img" />',
  'import { "Box" as Tile } from "@mui/material"; <Tile component="img" />',
  'import * as Material from "@mui/material"; <Material.Box component="img" />',
])('requires alternate text for %s', (source) => {
  const problems = diagnostics(source)

  expect(problems).toEqual([RULE])
})

it.each([
  '<img alt="" />',
  '<img alt="Castle" />',
  '<img alt={description} />',
  '<img alt={picture.description} />',
  "<img alt={'Castle'} />",
  FROM_FACADE +
    '<Box data:kind="meaningful" {...pictureProps} component="img" alt="" />',
  FROM_FACADE + '<Box component="div" />',
  FROM_FACADE + '<Box component={tagName} />',
  FROM_FACADE + '<Box component={`${tagName}`} />',
  'import { Box } from "./unrelated"; <Box component="img" />',
  'import { Box } from "@mui/material"; function fixture(Box) { return <Box component="img" /> }',
  'import * as Material from "@mui/material"; <Material.Group.Box component="img" />',
  'import * as Material from "./unrelated"; <Material.Box component="img" />',
  'import * as Material from "@mui/material"; <Material.Paper component="img" />',
  'import * as Material from "@mui/material"; <Material component="img" />',
  'import { Box } from "@mui/material"; <Box component={null} />',
  'import Tile from "./unrelated"; <Tile component="img" />',
  'import type { Box } from "@mui/material"; <Box component="img" />',
  'import { type Box } from "@mui/material"; <Box component="img" />',
  'import { Paper as Box } from "@mui/material"; <Box component="img" />',
  'import Box = require("./unrelated"); <Box component="img" />',
  'import Material from "@mui/material"; <Material.Box component="img" />',
  '<other.Box component="img" />',
  '<img alt={`Map ${name}`} />',
])('accepts explicit alternatives or a different element: %s', (source) => {
  const problems = diagnostics(source)

  expect(problems).toEqual([])
})
