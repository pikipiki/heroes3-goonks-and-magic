import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { required } from '../src/browser/required-value.mts'
import { requireFixture } from './quality/node-fixture.mts'
import type { NodeFixtureJson } from './quality/node-fixture.types.mts'
import type { DwellingReview } from './quality/node-dwelling-fixtures.mts'

declare const JSON: NodeFixtureJson
const moduleFile =
  process.env.TUM_LEGACY_MODULE ||
  new URL(
    '../scripts/era-bridge/objects/legacy-wog-dwellings.mjs',
    import.meta.url,
  )
const { compileLegacyWogDwellingPatch, prepareTumLegacyWogDwellings } =
  requireFixture(
    await import(
      (typeof moduleFile === 'string' ? pathToFileURL(moduleFile) : moduleFile)
        .href
    ),
    'dwellingModule',
  )
const row = {
    objectType: 17,
    objectSubtype: 80,
    name: 'Portal of Splendor',
    creatureIds: [202],
  },
  native: {
    creatures: string[][]
    templates: {
      default: { animation: string; mask: string[]; visitableFrom?: string[] }
    }
    sounds: { ambient: string[] }
  } = {
    creatures: [['wake-of-gods.level8units:supremeArchangel']],
    templates: {
      default: { animation: 'dwellings/zavg150z', mask: ['VVV', 'VBA'] },
    },
    sounds: { ambient: ['LOOPANG'] },
  }
const options = {
  row,
  key: 'portalOfSplendor',
  nativeDefinition: native,
  nativeTemplateBase: { visitableFrom: ['---', '+++', '+++'] },
  resolveCreature: (id: number) => (id === 202 ? 'tum-era:cherub' : undefined),
  resolveStats: (id: number) =>
    id === 202 ? { level: 7, growth: 1 } : undefined,
  levelBase: 0,
}

test('existing subtype merges by unqualified key while maps retain native WoG identity', () => {
  const r = compileLegacyWogDwellingPatch(options)

  assert.deepEqual(
    Object.keys(r.definition['core:creatureGeneratorCommon'].types),
    ['portalOfSplendor'],
  )
  assert.equal(r.reusesNativeType, 'wake-of-gods.level8units:portalOfSplendor')
  assert.deepEqual(
    r.definition['core:creatureGeneratorCommon'].types.portalOfSplendor
      .creatures,
    [['tum-era:cherub']],
  )
  assert.deepEqual(
    r.definition['core:creatureGeneratorCommon'].types.portalOfSplendor.guards,
    [{ type: 'tum-era:cherub', amount: 3 }],
  )
  assert.equal(
    r.definition['core:creatureGeneratorCommon'].types.portalOfSplendor
      .templates,
    undefined,
  )
})
test('qualified nested keys and unresolved actors fail closed', () => {
  assert.throws(
    () =>
      compileLegacyWogDwellingPatch({
        ...options,
        key: 'wake-of-gods.level8units:portalOfSplendor',
      }),
    (e) =>
      typeof e === 'object' &&
      e !== null &&
      'code' in e &&
      e.code === 'INVALID_LEGACY_DWELLING_KEY',
  )
  assert.throws(
    () =>
      compileLegacyWogDwellingPatch({
        ...options,
        resolveCreature: () => undefined,
      }),
    (e) =>
      typeof e === 'object' &&
      e !== null &&
      'code' in e &&
      e.code === 'UNRESOLVED_CREATURE',
  )
  assert.throws(
    () => prepareTumLegacyWogDwellings({}),
    (e) =>
      typeof e === 'object' &&
      e !== null &&
      'code' in e &&
      e.code === 'MISSING_LEGACY_WOG_PROOF',
  )
})
test('fixture template includes inherited native entrance directions and selected original graphics', () => {
  const r = compileLegacyWogDwellingPatch(options)

  assert.deepEqual(r.fixtureDefinition.templates.default.visitableFrom, [
    '---',
    '+++',
    '+++',
  ])
  assert.equal(
    r.fixtureDefinition.templates.default.animation,
    native.templates.default.animation,
  )

  const t = {
    animation: 'tum-era/objects/legacy/zavg150z.def',
    mask: ['VVVV', 'VBAV'],
    visitableFrom: ['---', '+-+', '+++'],
  }

  assert.deepEqual(
    compileLegacyWogDwellingPatch({ ...options, templateOverride: t })
      .fixtureDefinition.templates.default,
    t,
  )
  assert.equal(
    native.templates.default.visitableFrom,
    undefined,
    'Input remains unchanged',
  )
})
test(
  'optional original archives reproduce only complete installed stock WoG patches',
  { skip: !process.env.TUM_SOURCE || !process.env.TUM_WOG_STOCK_ARCHIVE },
  async () => {
    const project = process.env.TUM_PROJECT_ROOT || process.cwd()
    const { createProductionObjectResolvers, readJsonc } = requireFixture(
      await import(
        pathToFileURL(
          path.join(
            project,
            'scripts/era-bridge/objects/production-resolvers.mjs',
          ),
        ).href
      ),
      'dwellingResolvers',
    )
    const sourceRoot = process.env.TUM_SOURCE,
      r = createProductionObjectResolvers({ sourceRoot, projectRoot: project }),
      nativeRoot = path.join(project, 'mod/wake-of-gods/Mods/level8Units'),
      nativeTypes = requireFixture(
        readJsonc(path.join(nativeRoot, 'content/config/level8Dwellings.json')),
        'dwellingTypes',
      )['core:creatureGeneratorCommon'].types
    const nativeTemplateBase = requireFixture(
      readJsonc(
        path.join(project, 'work/vcmi-wasm/config/objects/dwellings.json'),
      ),
      'dwellingBase',
    ).creatureGeneratorCommon.base.base
    const result = prepareTumLegacyWogDwellings({
      sourceRoot,
      stockArchivePath: process.env.TUM_WOG_STOCK_ARCHIVE,
      nativeTypes,
      nativeTemplateBase,
      readNativeAnimation: (name: string) =>
        fs.readFileSync(path.join(nativeRoot, 'content/sprites', name)),
      ...r,
      subtypes: [80, 83, 84, 86, 88],
    })

    checkDwellingReview(result)

    const moduleUrl =
      typeof moduleFile === 'string' ? pathToFileURL(moduleFile) : moduleFile
    const { prepareTumObjectImport } = requireFixture(
      await import(new URL('./importer.mjs', moduleUrl).href),
      'dwellingImporter',
    )
    const imported = prepareTumObjectImport({
      sourceRoot,
      ...r,
      includeLegacyDwellings: true,
      legacyDwellingOptions: {
        stockArchivePath: process.env.TUM_WOG_STOCK_ARCHIVE,
        nativeTypes,
        nativeTemplateBase,
        readNativeAnimation: (name: string) =>
          fs.readFileSync(path.join(nativeRoot, 'content/sprites', name)),
        subtypes: [80, 83, 84, 86, 88],
      },
    })

    for (const c of result.compiled)
      assert.deepEqual(imported.files.get(c.config), result.files.get(c.config))

    assert(
      ![...imported.files.values()].some((b) =>
        b.toString().includes('eraDwelling17_80'),
      ),
      'Production importer must not create a replacement subtype',
    )

    const unproved = prepareTumObjectImport({
      sourceRoot,
      ...r,
      includeLegacyDwellings: true,
    })

    assert(
      unproved.diagnostics.some(
        (d) => d.id === '17_80' && d.code === 'MISSING_LEGACY_WOG_PROOF',
      ),
    )
    assert(!unproved.compiled.some((c) => c.id === '17_80'))
  },
)

function checkDwellingReview(result: DwellingReview): void {
  assert.deepEqual(result.diagnostics, [])
  assert.equal(result.compiled.length, 5)

  for (const c of result.compiled) {
    const types = requireFixture(
      JSON.parse(required(result.files.get(c.config), 'dwelling config')),
      'dwellingTypes',
    )['core:creatureGeneratorCommon'].types

    assert.deepEqual(Object.keys(types), [c.reusesNativeType.split(':').at(-1)])
    assert(c.fixtureDefinition.templates.default.visitableFrom.length === 3)
  }

  assert.equal(result.assets.length, 4)
  assert(
    result.equivalence.every(
      (x) => x.byteIdentical && x.blockedAndVisitableTilesIdentical,
    ),
  )
}
