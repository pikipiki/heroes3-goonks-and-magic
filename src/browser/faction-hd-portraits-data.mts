import type { PortraitCrop } from './goonk-hd-portraits-data.mjs'

type EighthTierSheet = readonly [town: string, base: string, upgrade: string]

const cell = 362
const columns = 3
const eighthCell = 512

const sheets: readonly (readonly [string, readonly string[]])[] = [
  [
    'conflux-early',
    [
      'core:pixie',
      'core:sprite',
      'third-upgrades:tumfairy',
      'core:airelemental',
      'core:stormelemental',
      'third-upgrades:tumhurricaneelemental',
      'core:waterelemental',
      'core:iceelemental',
      'third-upgrades:tumlifeelemental',
      'core:fireelemental',
      'core:energyelemental',
      'third-upgrades:tumplasmaelemental',
    ],
  ],
  [
    'conflux-late',
    [
      'core:earthelemental',
      'core:magmaelemental',
      'third-upgrades:tummineralelemental',
      'core:psychicelemental',
      'core:magicelemental',
      'third-upgrades:tumvoidelemental',
      'core:firebird',
      'core:phoenix',
      'wake-of-gods.level8units:sacredphoenix',
    ],
  ],
  [
    'dungeon-early',
    [
      'core:troglodyte',
      'core:infernaltroglodyte',
      'third-upgrades:tumphosphorescenttroglodyte',
      'core:harpy',
      'core:harpyhag',
      'third-upgrades:tumharpysanguinary',
      'core:beholder',
      'core:evileye',
      'third-upgrades:tummonstrouseye',
      'core:medusa',
      'core:medusaqueen',
      'third-upgrades:tummedusaempress',
    ],
  ],
  [
    'dungeon-late',
    [
      'core:minotaur',
      'core:minotaurking',
      'third-upgrades:tumblackminotaur',
      'core:manticore',
      'core:scorpicore',
      'third-upgrades:tumchimera',
      'core:reddragon',
      'core:blackdragon',
      'wake-of-gods.level8units:darknessdragon',
      'tum-era:chasmdragon',
    ],
  ],
  [
    'fortress-early',
    [
      'core:gnoll',
      'core:gnollmarauder',
      'third-upgrades:tumgnollshaman',
      'core:lizardman',
      'core:lizardwarrior',
      'third-upgrades:tumelitelizard',
      'core:serpentfly',
      'core:firedragonfly',
      'third-upgrades:tumchaoticdragonfly',
      'core:basilisk',
      'core:greaterbasilisk',
      'third-upgrades:tumlavabasilisk',
    ],
  ],
  [
    'fortress-late',
    [
      'core:gorgon',
      'core:mightygorgon',
      'third-upgrades:tumcatopleba',
      'core:wyvern',
      'core:wyvernmonarch',
      'third-upgrades:tumacidwyvern',
      'core:hydra',
      'core:chaoshydra',
      'wake-of-gods.level8units:hellhydra',
      'tum-era:nightmarehydra',
    ],
  ],
  [
    'inferno-early',
    [
      'core:imp',
      'core:familiar',
      'third-upgrades:tumvermin',
      'core:gog',
      'core:magog',
      'third-upgrades:tumwingedmagog',
      'core:hellhound',
      'core:cerberus',
      'third-upgrades:tumastralcerberus',
      'core:demon',
      'core:horneddemon',
      'third-upgrades:tumsharphorneddemon',
    ],
  ],
  [
    'inferno-late',
    [
      'core:pitfiend',
      'core:pitlord',
      'third-upgrades:tumpitmaster',
      'core:efreet',
      'core:efreetsultan',
      'third-upgrades:tumefreetrajah',
      'core:devil',
      'core:archdevil',
      'wake-of-gods.level8units:hellbaron',
      'tum-era:antichrist',
    ],
  ],
  [
    'necropolis-early',
    [
      'core:skeleton',
      'core:skeletonwarrior',
      'third-upgrades:tumskeletonknight',
      'core:walkingdead',
      'core:zombielord',
      'third-upgrades:tumghoul',
      'core:wight',
      'core:wraith',
      'third-upgrades:tumspecter',
      'core:vampire',
      'core:vampirelord',
      'third-upgrades:tumnosferatu',
    ],
  ],
  [
    'necropolis-late',
    [
      'core:lich',
      'core:powerlich',
      'third-upgrades:tumlichking',
      'core:blackknight',
      'core:dreadknight',
      'third-upgrades:tumdeathknight',
      'core:bonedragon',
      'core:ghostdragon',
      'wake-of-gods.level8units:blooddragon',
      'tum-era:redbonesdragon',
    ],
  ],
  [
    'rampart-early',
    [
      'core:centaur',
      'core:centaurcaptain',
      'third-upgrades:tumcentaurgeneral',
      'core:dwarf',
      'core:battledwarf',
      'third-upgrades:tumberserkerdwarf',
      'core:woodelf',
      'core:grandelf',
      'third-upgrades:tumsharpshooterelf',
      'core:pegasus',
      'core:silverpegasus',
      'third-upgrades:tumgoldenpegasus',
    ],
  ],
  [
    'rampart-late',
    [
      'core:dendroidguard',
      'core:dendroidsoldier',
      'third-upgrades:tumelderdendroid',
      'core:unicorn',
      'core:warunicorn',
      'third-upgrades:tumlegendaryunicorn',
      'core:greendragon',
      'core:golddragon',
      'wake-of-gods.level8units:diamonddragon',
      'tum-era:gemdragon',
    ],
  ],
  [
    'stronghold-early',
    [
      'core:goblin',
      'core:hobgoblin',
      'third-upgrades:tumhobgoblinoverlord',
      'core:goblinwolfrider',
      'core:hobgoblinwolfrider',
      'third-upgrades:tumwolfriderkiller',
      'core:orc',
      'core:orcchieftain',
      'third-upgrades:tumorcleader',
      'core:ogre',
      'core:ogremage',
      'third-upgrades:tumelderogre',
    ],
  ],
  [
    'stronghold-late',
    [
      'core:roc',
      'core:thunderbird',
      'third-upgrades:tumlightningbird',
      'core:cyclop',
      'core:cyclopking',
      'third-upgrades:tumcyclopsemperor',
      'core:behemoth',
      'core:ancientbehemoth',
      'wake-of-gods.level8units:ghostbehemoth',
      'tum-era:ancestralbehemoth',
    ],
  ],
  [
    'tower-early',
    [
      'core:gremlin',
      'core:mastergremlin',
      'third-upgrades:tumgrandmastergremlin',
      'core:stonegargoyle',
      'core:obsidiangargoyle',
      'third-upgrades:tummarblegargoyle',
      'core:irongolem',
      'core:stonegolem',
      'third-upgrades:tumsteelgolem',
      'core:mage',
      'core:archmage',
      'third-upgrades:tumsupremearchmage',
    ],
  ],
  [
    'tower-late',
    [
      'core:genie',
      'core:mastergenie',
      'third-upgrades:tumarcanegenie',
      'core:naga',
      'core:nagaqueen',
      'third-upgrades:tumnagaempress',
      'core:giant',
      'core:titan',
      'wake-of-gods.level8units:lordofthunder',
      'tum-era:guardianofzeus',
    ],
  ],
]

function cropCell(sheet: string, size: number, column: number, row: number) {
  return {
    file: `h3-theme/faction-creatures/${sheet}-v1.webp`,
    x: column * size + 2,
    y: row * size + 2,
    w: size - 4,
    h: size - 4,
  }
}

const portraits: Record<string, PortraitCrop> = {}
for (const [sheet, creatures] of sheets)
  creatures.forEach((creature, index) => {
    const row = Math.floor(index / columns)
    portraits[creature] = cropCell(sheet, cell, index % columns, row)
  })

export const eighthTierSheets: readonly EighthTierSheet[] = [
  ['castle', 'tum-era:eracreature269', 'tum-era:eracreature278'],
  ['rampart', 'tum-era:eracreature349', 'tum-era:eracreature350'],
  ['tower', 'tum-era:eracreature271', 'tum-era:eracreature280'],
  ['inferno', 'tum-era:eracreature337', 'tum-era:eracreature338'],
  ['necropolis', 'tum-era:eracreature331', 'tum-era:eracreature332'],
  ['dungeon', 'tum-era:eracreature351', 'tum-era:eracreature352'],
  ['stronghold', 'tum-era:eracreature275', 'tum-era:eracreature283'],
  ['fortress', 'tum-era:eracreature353', 'tum-era:eracreature354'],
  ['conflux', 'tum-era:eracreature355', 'tum-era:eracreature356'],
]

for (const [town, ...creatures] of eighthTierSheets)
  creatures.forEach((creature, index) => {
    portraits[creature] = cropCell(`${town}-eighth`, eighthCell, index, 0)
  })

portraits['tum-era:divinephoenix'] = {
  file: 'h3-theme/faction-creatures/divine-phoenix-v1.webp',
  x: 0,
  y: 0,
  w: 768,
  h: 768,
}

export default portraits
