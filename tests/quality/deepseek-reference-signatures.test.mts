import { resolve } from 'node:path'

import { expect, test } from 'vitest'

import { nativeDrafts } from './deepseek-native-drafts.mts'
import { journeyParameterDraft } from './deepseek-journey-parameters.mts'
import { guardedMigrationDifference } from './migration-narrowing-guards.mts'
import { browserParameterDraft } from './deepseek-browser-parameters.mts'
import { testReadDrafts } from './deepseek-test-reads.mts'
import { referenceSignatures } from './deepseek-reference-signatures.mts'
import {
  checkVirtualTypescript,
  compilerDiagnostics,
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

const JOURNEY_TARGET = 'work/browser-tests/example-native-e2e.mts'
const NATIVE_IMPORT = "import { chooseAction } from './native-journey.mjs'"
const LOBBY_IMPORT = "import { openLobby } from './lobby-visual-journey.mts'"
const JOURNEY_READ = 'function read(journey) { return journey.page }'

test.each([
  [NATIVE_IMPORT, 'NativeJourney'],
  [LOBBY_IMPORT, 'LobbyJourney'],
])(
  'types the journey supplied by %s without changing execution',
  (header, contract) => {
    const source = [header, JOURNEY_READ].join('\n')
    const result = journeyParameterDraft(source, JOURNEY_TARGET)

    expect(result).toContain('journey: ' + contract)
    expect(journeyParameterDraft(result, JOURNEY_TARGET)).toBe(result)
    expect(
      guardedMigrationDifference(source, result, JOURNEY_TARGET),
    ).toBeUndefined()
  },
)

test('leaves ambiguous journeys and existing contracts alone', () => {
  const ambiguous = [NATIVE_IMPORT, LOBBY_IMPORT, JOURNEY_READ].join('\n')
  const unrelated = [NATIVE_IMPORT, JOURNEY_READ].join('\n')
  const reserved = [unrelated, 'type NativeJourney = string'].join('\n')
  const fake = ['// ' + NATIVE_IMPORT, JOURNEY_READ].join('\n')

  expect(journeyParameterDraft(ambiguous, JOURNEY_TARGET)).toBe(ambiguous)
  expect(journeyParameterDraft(unrelated, 'tests/example.mts')).toBe(unrelated)
  expect(journeyParameterDraft(reserved, JOURNEY_TARGET)).toBe(reserved)
  expect(journeyParameterDraft(fake, JOURNEY_TARGET)).toBe(fake)
})

test('keeps only journey annotations compatible with the original diagnostics', () => {
  const root = resolve(import.meta.dirname, '../..')
  const path = resolve(root, JOURNEY_TARGET)
  const source = [
    "import { openNativeJourney } from './native-journey.mjs'",
    "import { chromium } from 'playwright-core'",
    'export function read(journey) { return journey.page }',
    'export function invalid(journey) { return journey.other }',
    'export function title(page) { return page.title() }',
    'export function rejected(page) { return page.unavailable() }',
    'export { openNativeJourney, chromium }',
  ].join('\n')
  const files = new Map([[path, source]])
  const options = compilerOptions()
  const project = virtualProject(files, options)
  const errors = compilerDiagnostics(project)
  const drafts = nativeDrafts(files, options, project, errors, root)
  const draft = drafts.get(path)

  expect(draft?.source).toContain('title(page: Page)')
  expect(draft?.source).toContain('read(journey: NativeJourney)')
  expect(draft?.source).toContain('invalid(journey)')
  expect(draft?.source).toContain('rejected(page)')
  expect(draft?.diagnostics).toHaveLength(2)
  expect(draft?.diagnostics[1]).toContain("TS7006: Parameter 'page'")
  expect(draft?.diagnostics[0]).toContain("TS7006: Parameter 'journey'")
  expect(
    guardedMigrationDifference(source, draft?.source ?? '', JOURNEY_TARGET),
  ).toBeUndefined()
})
