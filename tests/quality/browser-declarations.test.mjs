import {
  existsSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import typescript from 'typescript'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'

const root = resolve(import.meta.dirname, '../..')
const sources = join(root, 'src/browser')

const readBattles = (name) =>
  JSON.parse(
    readFileSync(
      join(root, 'tests/fixtures/browser-declarations', `${name}.json`),
      'utf8',
    ),
  )

const recorded = readBattles('native-battle')
const recordedStates = [
  ...recorded.states,
  ...readBattles('native-battle-units').states,
]
const catalogues = {
  'campaign-media-data': ['campaignMedia'],
  'campaign-movie-data': ['campaignMovieMedia'],
  'creature-combat-profiles-data': [
    'combatRules',
    'damageSpells',
    'creatureCombatProfiles',
  ],
  'goonk-hd-portraits-data': ['default'],
  'spell-icons-data': ['default'],
  'temporary-startup': ['default', 'gameplayReads'],
  'town-building-crops': ['townBuildingCrops'],
  'town-building-names': ['townBuildingNames'],
  'town/building-art': ['townBuildingArt'],
}
const invalidSamples = {
  crop: `import type { SpriteCrop } from '${sources}/town-building-crops.mjs'
export const crop: SpriteCrop = [1, 2, 3]
`,
  battle: `import type { BattleState } from '${sources}/battle-state.mjs'
const state = { battleCells: [{ hex: 1, x: 2, y: 3, reachable: 'yes' }] }
export const battle: BattleState = state
`,
  bonus: `import type { CombatBonus } from '${sources}/creature-combat-profiles-data.mjs'
export const bonus: CombatBonus = { type: 'CASTS', val: '3' }
`,
}
let folder
let program

const declarations = readdirSync(sources, { recursive: true })
  .filter((name) => name.endsWith('.d.mts'))
  .map((name) => name.slice(0, -'.d.mts'.length))
const served = declarations.filter((name) =>
  existsSync(join(root, 'web', `${name}.mjs`)),
)

const loadServed = (name) => import(join(root, 'web', `${name}.mjs`))

async function catalogueSamples() {
  const samples = {}

  for (const [name, exports] of Object.entries(catalogues)) {
    const data = await loadServed(name)

    for (const [index, key] of exports.entries())
      samples[`${name.replace('/', '-')}-${index}`] =
        `import type * as declared from '${sources}/${name}.mjs'
export const sample: typeof declared.${key} = ${JSON.stringify(data[key])}
`
  }

  return samples
}

const engineSample = `import type { SpriteBounds } from '${sources}/battle-sprite-bounds.mjs'
import type { BattleState } from '${sources}/battle-state.mjs'
const states = ${JSON.stringify(recordedStates)}
export const battles: readonly BattleState[] = states
export const bounds: readonly SpriteBounds[] = ${JSON.stringify(recorded.bounds)}
`

const samplePath = (name) => join(folder, `${name}.mts`)

const diagnosticsOf = (name) =>
  typescript
    .getPreEmitDiagnostics(program, program.getSourceFile(samplePath(name)))
    .map(({ messageText }) =>
      typescript.flattenDiagnosticMessageText(messageText, '\n'),
    )

function declaredFields(module, type) {
  const checker = program.getTypeChecker()
  const file = program.getSourceFile(join(sources, `${module}.d.mts`))
  const symbol = checker
    .getExportsOfModule(checker.getSymbolAtLocation(file))
    .find(({ name }) => name === type)

  return checker
    .getPropertiesOfType(checker.getDeclaredTypeOfSymbol(symbol))
    .map(({ name }) => name)
}

function runtimeKind(type) {
  if (type.getCallSignatures().length) return 'function'

  return type.flags & typescript.TypeFlags.StringLike ? 'string' : 'object'
}

let samples

beforeAll(async () => {
  folder = mkdtempSync(join(tmpdir(), 'browser-declarations-'))
  samples = await catalogueSamples()

  const files = { ...samples, engine: engineSample, ...invalidSamples }

  for (const [name, source] of Object.entries(files))
    writeFileSync(samplePath(name), source)

  const { options } = typescript.getParsedCommandLineOfConfigFile(
    join(root, 'tsconfig.browser.json'),
    {},
    { ...typescript.sys, onUnRecoverableConfigFileDiagnostic: vi.fn() },
  )

  program = typescript.createProgram(
    [
      ...Object.keys(files).map(samplePath),
      ...declarations.map((name) => join(sources, `${name}.d.mts`)),
    ],
    options,
  )
}, 60_000)

afterAll(() => rmSync(folder, { recursive: true, force: true }))

it('declares only values that the served modules export', async () => {
  const checker = program.getTypeChecker()

  for (const name of served) {
    const module = await loadServed(name)
    const file = program.getSourceFile(join(sources, `${name}.d.mts`))
    const values = checker
      .getExportsOfModule(checker.getSymbolAtLocation(file))
      .map((symbol) => ({
        name: symbol.name,
        value:
          symbol.flags & typescript.SymbolFlags.Alias
            ? checker.getAliasedSymbol(symbol)
            : symbol,
      }))
      .filter(({ value }) => value.flags & typescript.SymbolFlags.Value)

    expect(values.length).toBeGreaterThan(0)

    for (const { name: exported, value } of values)
      expect(typeof module[exported], `${name} ${exported}`).toBe(
        runtimeKind(checker.getTypeOfSymbolAtLocation(value, file)),
      )
  }
})

it('describes the complete generated catalogues', () => {
  for (const name of Object.keys(samples))
    expect(diagnosticsOf(name), name).toEqual([])
})

it('describes the battles published by the native engine', () => {
  expect(diagnosticsOf('engine')).toEqual([])
})

it('declares only battle fields that the native engine publishes', () => {
  const { bounds } = recorded
  const states = recordedStates
  const publishers = {
    BattleState: states,
    BattleCell: states.flatMap(({ battleCells }) => battleCells),
    BattleUnit: states.flatMap(({ battleUnits }) => battleUnits),
    ActiveBattleUnit: states.map(({ activeUnit }) => activeUnit),
  }
  const missing = Object.entries(publishers).flatMap(([type, records]) =>
    declaredFields('battle-state', type)
      .filter((field) => !records.some((record) => field in record))
      .map((field) => `${type}.${field}`),
  )

  expect(missing).toEqual([
    'BattleState.selectedSpellId',
    'BattleUnit.attackLosses',
    'BattleUnit.spellEstimate',
    'BattleUnit.countBounds',
    'ActiveBattleUnit.canHealOrBuff',
  ])
  expect(declaredFields('battle-sprite-bounds', 'SpriteBounds')).toEqual(
    Object.keys(bounds[0]),
  )
})

it('refuses data that breaks the declarations', () => {
  for (const name of Object.keys(invalidSamples))
    expect(diagnosticsOf(name), name).toHaveLength(1)
})
