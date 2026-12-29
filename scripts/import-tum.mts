import fs from 'node:fs'
import {
  readEraArchive,
  readCreatureTable,
  creatureStats,
} from './era-bridge/resources.mjs'
import { compileRegenerationService } from './era-bridge/runtime-policy.mjs'
import { normalizeTum } from './normalize-tum.mjs'
import path from 'node:path'
import { readDefFrame } from './era-bridge/def-frame.mjs'
import { copyModAssets } from './mod-assets.mjs'
import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
const require = createRequire(path.resolve('work/browser-tests/package.json'))
const sharp = require('sharp'),
  JSON5 = require('json5')
const sources = path.resolve(process.argv[2] || '..')
const era = path.join(sources, 'Third-Upgrade-Mod-Full'),
  vcmi = path.join(sources, 'third-upgrades')
const readJSON: (file: string) => ReturnType<typeof JSON5.parse> = (file) =>
  JSON5.parse(fs.readFileSync(file, 'utf8'))
const writeJSON: (file: string, data: unknown) => void = (file, data) => {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, JSON.stringify(data, null, 2) + '\n')
}
const commit: (dir: string) => string = (dir) =>
  execFileSync('git', ['-C', dir, 'rev-parse', 'HEAD'], {
    encoding: 'utf8',
  }).trim()
const target = 'mod/third-upgrades'
if (fs.existsSync(target))
  throw Error(
    'mod/third-upgrades existe déjà ; conserver ses corrections locales avant une réimportation.',
  )
// The separate tow-tum mod repeats the nine vanilla town upgrades. Do not stack it.
const archivePath = path.join(era, 'Data/AmeCre.pac')
const archiveStat = fs.lstatSync(archivePath)
if (!archiveStat.isFile() || archiveStat.size > 256 * 1024 * 1024)
  throw new Error('Invalid TUM archive file: ' + archivePath)
const bridgedArchive = readEraArchive(fs.readFileSync(archivePath), {
  source: 'Data/AmeCre.pac',
})
if (
  bridgedArchive.sha256 !==
  '452c833214b4c6df2a5e430bf4dd526ccd71792ede166ac2d77646516322731c'
)
  throw new Error('Unexpected TUM 3.5.0 archive SHA-256')
const extra = 'mod/tum-era'
const sprites = extra + '/content/Sprites/tum-era'
const resources = new Map(
  ['cr224.def', 'AVWCR224.DEF', 'AVWCR224.msk'].map((name) => [
    name,
    bridgedArchive.extract(name),
  ]),
)
// Read original portrait frame 224; preserve the palette and transparent index.
async function portrait(name: string, index: number): Promise<Buffer> {
  const { rgba, width, height } = readDefFrame(
    bridgedArchive.extract(name),
    index,
    { legacyPortrait: true },
  )
  return sharp(rgba, { raw: { width, height, channels: 4 } })
    .png()
    .toBuffer()
}
resources.set('portrait-small.png', await portrait('cprsmall.def', 224))
resources.set('portrait-large.png', await portrait('twcrport.def', 224))
// CRTRAITS contains quoted multiline descriptions, so locate the named row.
const statRows = readCreatureTable(
  bridgedArchive.extract('Crtraits.txt').toString('latin1'),
)
const sourceStats = creatureStats(statRows[224])
const creature = structuredClone(
  readJSON(
    'mod/wake-of-gods/Mods/level8Units/content/config/creatures/bloodDragon.json',
  ).bloodDragon,
)
Object.assign(creature, sourceStats)
creature.level = 7
creature.abilities.regeneration = { type: 'HP_REGENERATION', val: 50 }
creature.abilities.noRetaliation = { type: 'BLOCKS_RETALIATION' }
creature.graphics = {
  ...creature.graphics,
  animation: 'tum-era/cr224',
  map: 'tum-era/AVWCR224',
  iconSmall: 'tum-era/portrait-small',
  iconLarge: 'tum-era/portrait-large',
}
copyModAssets(path.join(vcmi, 'third-upgrades'), target)
fs.mkdirSync(sprites, { recursive: true })
for (const [name, bytes] of resources)
  fs.writeFileSync(path.join(sprites, name), bytes)
// Attack sounds and native age/life-drain/fear follow the existing WoG port.
writeJSON(extra + '/mod.json', {
  name: 'TUM ERA — Red Bones Dragon',
  author: 'VMaiko, PerryR, Archer30; adaptation VCMI Heroes Goonk',
  version: '0.1.0',
  modType: 'Creatures',
  compatibility: { min: '1.7.3' },
  depends: ['third-upgrades', 'wake-of-gods.level8units'],
  creatures: ['config/red-bones-dragon.json'],
  factions: ['config/necropolis.json'],
})
writeJSON(extra + '/content/config/red-bones-dragon.json', {
  redBonesDragon: creature,
  'wake-of-gods.level8units:bloodDragon': { upgrades: ['redBonesDragon'] },
})
const town = readJSON(
  target + '/content/config/town-screen/necropolis/factions.json',
)['core:necropolis'].town
const hallSlots = structuredClone(town.hallSlots)
hallSlots[4][2].push('dwellingUp3Lvl7')
writeJSON(extra + '/content/Sprites/tum-era/necropolis-hall.json', {
  images: Array.from({ length: 58 }, (_, frame) => ({
    frame,
    defFile: 'town-screen/necropolis/ALTHALLNECR',
    defFrame: frame > 50 ? 50 : frame,
  })),
})
const creatures = structuredClone(town.creatures)
creatures[6].push('redBonesDragon')
writeJSON(extra + '/content/config/necropolis.json', {
  'core:necropolis': {
    town: {
      hallSlots,
      creatures,
      buildingsIcons: 'tum-era/necropolis-hall',
      structures: {
        dwellingUp3Lvl7: {
          ...town.structures.dwellingUp2Lvl7,
          builds: 'dwellingUp3Lvl7',
          hidden: false,
        },
      },
      buildings: {
        dwellingUp3Lvl7: {
          id: 57,
          name: 'Upg. Bloody Vault',
          description: 'Allows recruitment and upgrades of Red Bones Dragons.',
          upgrades: 'dwellingUp2Lvl7',
          requires: ['dwellingUp2Lvl7'],
          cost: { wood: 10, ore: 10, mercury: 20, gold: 30000 },
        },
      },
    },
  },
})
writeJSON('TUM-UPSTREAM.json', {
  engine: 'VCMI 1.7.3',
  sources: [
    {
      repository: 'https://github.com/vcmi-mods/third-upgrades',
      commit: commit(vcmi),
      version: readJSON(target + '/mod.json').version,
      installed: true,
    },
    {
      repository: 'https://github.com/VMaiko1634/Third-Upgrade-Mod-Full',
      commit: commit(era),
      version: '3.5.0',
      installed: 'Red Bones Dragon resources and VCMI adaptation only',
    },
    {
      repository: 'https://github.com/misiokles/tow-tum',
      commit: commit(path.join(sources, 'tow-tum')),
      installed: false,
      reason:
        'Standalone alternative duplicates the same nine towns. Not enabled alongside third-upgrades.',
    },
  ],
  eraArchiveSHA256: bridgedArchive.sha256,
  adaptation: {
    stats: 'AmeCre.pac/Crtraits.txt, Red Bones Dragon row',
    regeneration: 'Data/Creatures/224.cfg: 50 HP, 100% chance',
    portraits: 'AmeCre.pac/cprsmall.def and twcrport.def, frame 224',
    buildings:
      'Fourth Necropolis dwelling; reuses the advanced Dragon Vault art and icon. Building price is a local balance choice.',
    abilities:
      'Native WoG age, life drain, fear and morale bonuses; regeneration and no retaliation added. ERA hit effects and full ERM runtime are not ported.',
  },
  remaining:
    'Other ERA-only fourth upgrades, scripts and mechanisms are not implemented by this integration.',
})
writeJSON(
  extra + '/content/config/era-bridge-runtime.json',
  compileRegenerationService(
    fs.readFileSync(path.join(era, 'Data/Creatures/224.cfg'), 'utf8'),
    { source: 'Data/Creatures/224.cfg', target: 'tum-era:redBonesDragon' },
  ).policy,
)
normalizeTum()
console.log(
  'Imported Wrath of the Creators and the Red Bones Dragon adaptation.',
)
