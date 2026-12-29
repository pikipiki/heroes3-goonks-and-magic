import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import {
  compileDailyResourceService,
  mergeRuntimePolicies,
} from './era-bridge/runtime-policy.mjs'
import { parseJsonc } from './era-bridge/artifacts/importer.mjs'
type ResourceGenerationFile = {
  readonly crystalDragon: {
    readonly abilities: {
      readonly crystals: {
        readonly type: string
      }
    }
  }
  readonly diamondDragon: {
    readonly abilities: {
      readonly generateGems: {
        readonly type: string
        readonly subtype: string
      }
    }
  }
  creatures: string[] | undefined
}
const source = path.resolve(process.argv[2] || '../Third-Upgrade-Mod-Full'),
  destination = path.resolve(process.argv[3] || 'mod/tum-era'),
  read = (p: string): ResourceGenerationFile =>
    parseJsonc(fs.readFileSync(p, 'utf8')),
  write = (p: string, v: unknown): void => {
    fs.mkdirSync(path.dirname(p), { recursive: true })
    fs.writeFileSync(p, JSON.stringify(v, null, 2) + '\n')
  }
const script = fs.readFileSync(
  path.join(source, 'Data/s/-1000 tum - Archer.erm'),
  'utf8',
)
for (const address of [4950323, 4950736, 7691000])
  assert(
    script.includes(`!!UN:C${address}/4/9999;`),
    'Changed original resource-generation patch',
  )
const core = read('work/vcmi-wasm/config/creatures/neutral.json').crystalDragon,
  diamond = read(
    'mod/wake-of-gods/Mods/level8Units/content/config/creatures/diamondDragon.json',
  ).diamondDragon
assert.equal(core.abilities.crystals.type, 'SPECIAL_CRYSTAL_GENERATION')
assert.equal(diamond.abilities.generateGems.type, 'GENERATE_RESOURCE')
assert.equal(diamond.abilities.generateGems.subtype, 'gems')
const cfg = fs.readFileSync(
    path.join(source, 'Data/Creatures/133.cfg'),
    'utf8',
  ),
  diamondCfg = fs.readFileSync(
    path.join(source, 'Data/Creatures/151.cfg'),
    'utf8',
  )
assert(
  !/^ResGen_/m.test(diamondCfg),
  'Diamond Dragon now has original daily income: port changed fields before importing',
)
const resource = (id: number): string | undefined =>
    [
      'core:wood',
      'core:mercury',
      'core:ore',
      'core:sulfur',
      'core:crystal',
      'core:gems',
      'core:gold',
      'wake-of-gods.mithril:mithril',
    ][id],
  compiled = compileDailyResourceService<'core:crystalDragon'>(cfg, {
    source: 'Data/Creatures/133.cfg',
    target: 'core:crystalDragon',
    resolveResource: resource,
  })
write(path.join(destination, 'content/config/resource-generation.json'), {
  'core:crystalDragon': { abilities: { crystals: null } },
  'wake-of-gods.level8units:diamondDragon': {
    abilities: { generateGems: null },
  },
})
const policyFile = path.join(
  destination,
  'content/config/era-bridge-runtime.json',
)
write(policyFile, mergeRuntimePolicies([read(policyFile), compiled.policy]))
const manifestFile = path.join(destination, 'mod.json'),
  manifest = read(manifestFile),
  config = 'config/resource-generation.json'
manifest.creatures ??= []
if (!manifest.creatures.includes(config)) manifest.creatures.push(config)
write(manifestFile, manifest)
console.log(
  JSON.stringify({
    crystalDragon: compiled.policy.creatures['core:crystalDragon'],
    disabledOriginalGenerators: [
      'Crystal Dragon weekly crystals',
      'Diamond Dragon native daily gems',
    ],
    diamondSourceDailyGeneration:
      'Absent in the original151.cfg; no replacement amount invented',
    scope:
      'resource generation only; other creature changes remain independently audited',
  }),
)
