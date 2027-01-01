import { resolve } from 'node:path'

import { expect, test } from 'vitest'

import { browserParameterDraft } from './deepseek-browser-parameters.mts'
import { testReadDrafts } from './deepseek-test-reads.mts'
import { referenceSignatures } from './deepseek-reference-signatures.mts'
import {
  checkVirtualTypescript,
  compilerOptions,
  virtualProject,
} from './mechanical-typescript-project.mts'

const FILENAME = resolve(
  import.meta.dirname,
  'hero-equipment-army-fixtures.mts',
)
const SOURCE = `import { createMapSettings } from '../../web/map-settings.mjs'
void createMapSettings
`

test('includes the tracked local declaration behind an imported signature', () => {
  const sources = new Map([[FILENAME, SOURCE]])
  const project = virtualProject(sources, compilerOptions())
  const source = project.getSourceFile(FILENAME)

  if (!source) {
    throw new Error('Missing fixture source')
  }

  const references = referenceSignatures(source, project)

  expect(
    references['tests/quality/hero-equipment-army-fixtures.d.mts'],
  ).toContain(
    'export function setupArmyEquipment(language?: string): ArmyEquipmentFixture',
  )
  expect(references['../../web/map-settings.mjs']).toContain(
    'PreferenceStorage',
  )
  expect(references['src/browser/storage-platform.d.mts']).toContain(
    'getItem(preferenceKey: string): unknown',
  )
  expect(references['src/browser/map-settings.mts#MapSettings']).toContain(
    'interface MapSettings',
  )
  expect(references['src/browser/map-settings.mts']).toBeUndefined()
})

test('exposes the checked command signature without sending its implementation', () => {
  const path = resolve(
    import.meta.dirname,
    '../../work/browser-tests/case-native-e2e.mts',
  )
  const source = "import { requireCommand } from './native-command-payload.mts'"
  const project = virtualProject(new Map([[path, source]]), compilerOptions())
  const parsed = project.getSourceFile(path)

  if (!parsed) {
    throw new Error('Missing command source')
  }

  const references = referenceSignatures(parsed, project)
  const contract = references['./native-command-payload.mts']

  expect(contract).toContain(
    'requireCommand: (values: unknown) => [number, number, number, number, number, number]',
  )
  expect(contract).not.toContain('throw')
  expect(
    references['work/browser-tests/native-command-payload.mts'],
  ).toBeUndefined()
})

test('checks public browser imports and the installation fixture against their real types', () => {
  const source = `import { createTemporaryBoot } from '/web/boot-screen.mjs'
import { setEngineLanguage } from '/web/i18n.mjs'
window.fixtureWrites = []
setEngineLanguage('fr')
createTemporaryBoot(document.body)
createTemporaryBoot(null)
window.fixtureWrites.push({ path: 42, offset: 0, length: 1, size: 1 })
`
  const diagnostics = checkVirtualTypescript(new Map([[FILENAME, source]]))
  const messages = diagnostics.get(FILENAME)

  expect(messages).toEqual([
    expect.stringContaining('TS2345:'),
    expect.stringContaining('TS2322:'),
  ])
})

const COMPARISON = 'tests/quality/compare-screens.mts'
const CAPTURE = 'function capture(browser, page) { return page.title() }'

test('uses the comparison runner’s own Playwright contracts', () => {
  const direct = "import { chromium } from 'playwright'\n" + CAPTURE
  const loaded = [
    "import { createRequire } from 'node:module'",
    'const requireGame = createRequire(import.meta.url)',
    "const { chromium } = requireGame('playwright-core')",
    CAPTURE,
  ].join('\n')
  const unrelated = direct.replace('playwright', './runner.mts')

  const typed = browserParameterDraft(direct, COMPARISON)
  const partial = browserParameterDraft(loaded, COMPARISON)

  expect(typed).toContain("import type { Browser, Page } from 'playwright'")
  expect(typed).toContain('capture(browser: Browser, page: Page)')
  expect(partial).toContain("import type { Page } from 'playwright-core'")
  expect(partial).toContain('capture(browser, page: Page)')
  expect(browserParameterDraft(unrelated, COMPARISON)).toBe(unrelated)
  expect(browserParameterDraft(typed, COMPARISON)).toBe(typed)
})

const CLICK_SOURCE = `import { userEvent } from 'storybook/test'
import { expect } from 'vitest'
const button = document.querySelector('button')
await userEvent.click(button)
userEvent.click(button)
await expect(userEvent.click(button)).rejects.toThrow()
try { await userEvent.click(button) } catch {}
`

test('only guards a standalone awaited click on a nullable element', () => {
  const root = resolve(import.meta.dirname, '../..')
  const path = resolve(import.meta.dirname, 'comparison.dom.test.mts')
  const inputs = new Map([[path, CLICK_SOURCE]])
  const options = compilerOptions()
  const diagnostics = checkVirtualTypescript(inputs, options)
  const context = { options, roots: [path] }

  const drafts = testReadDrafts(inputs, inputs, context, root, diagnostics)
  const guarded = CLICK_SOURCE.replace(
    'await userEvent.click(button)',
    "await userEvent.click(required(button, 'test value'))",
  )

  expect(drafts.get(path)).toBe(
    "import { required } from '../../src/browser/required-value.mts'\n" +
      guarded,
  )
})
