import { fileURLToPath } from 'node:url'
import { ESLint } from 'eslint'
import { expect, it } from 'vitest'

const eslint = new ESLint({
  cwd: fileURLToPath(new URL('../..', import.meta.url)),
  overrideConfigFile: fileURLToPath(
    new URL('./eslint.config.mjs', import.meta.url),
  ),
})

async function problemsIn(source) {
  const [{ messages }] = await eslint.lintText(source, {
    filePath: 'src/components/Scene/Scene.test.tsx',
  })

  return messages.map(({ ruleId }) => ruleId)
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
