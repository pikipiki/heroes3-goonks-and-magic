import { resolve } from 'node:path'

import { expect, test } from 'vitest'

import { referenceSignatures } from './deepseek-reference-signatures.mts'
import {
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
