import { fileURLToPath } from 'node:url'
import { ESLint } from 'eslint'
import { expect, it } from 'vitest'
import configuration from './eslint.config.mjs'

const eslint = new ESLint({
  cwd: fileURLToPath(new URL('../..', import.meta.url)),
  overrideConfigFile: true,
  overrideConfig: configuration,
})

async function problemsIn(
  source: string,
  filePath = 'src/components/Scene/Scene.test.tsx',
): Promise<(string | null)[]> {
  const results = await eslint.lintText(source, { filePath })

  return results.flatMap(({ messages }) => messages.map(({ ruleId }) => ruleId))
}

it.each([
  "import { showScene } from '../../main'",
  "import { createRoot } from 'react-dom/client'",
  "import { screen } from 'storybook/test'",
  "import { renderScreen } from '../../ui/runtime.mjs'",
])('refuses a test that mounts its own page: %s', async (source) => {
  expect(await problemsIn(source)).toEqual(['no-restricted-imports'])
})

it('refuses an element created by hand', async () => {
  expect(await problemsIn("document.createElement('main')")).toEqual([
    'no-restricted-syntax',
  ])
})

it('accepts React Testing Library', async () => {
  expect(
    await problemsIn(
      "import { render, screen } from '@testing-library/react'\nrender(<main />)\nscreen.getByRole('main')",
    ),
  ).toEqual([])
})

it('asks a story to name the properties it reads', async () => {
  const story = 'src/components/Scene/Scene.stories.tsx'

  expect(
    await problemsIn('const show: Play = ({ args }) => args.onOpen()', story),
  ).toEqual(['no-restricted-syntax'])
  expect(
    await problemsIn(
      'const show: Play = ({ args: { onOpen } }) => onOpen()',
      story,
    ),
  ).toEqual([])
})
