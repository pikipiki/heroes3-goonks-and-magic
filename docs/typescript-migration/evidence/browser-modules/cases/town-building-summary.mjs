import { oddValues } from '../inputs.mjs'

const keys = [
  ...oddValues,
  'dwellingLvl1',
  'dwellingUpLvl7',
  'mageGuild1',
  'mageGuild5',
  'horde1',
  'horde2Upgr',
  'villageHall',
  'townHall',
  'cityHall',
  'capitol',
  'capitolX',
  'marketplace',
  'resourceSilo',
  'fort',
  'citadel',
  'castle',
  'tavern',
  'blacksmith',
  'shipyard',
  'ship',
  'grail',
  'extraCapitol',
  'extraTownHall',
  'special',
  'special0',
  'special1',
  'special2',
  'special3',
  'special4',
  'special5',
  'special10',
  'special1b',
  'core:special2',
  'a:b:tavern',
  'tavern:',
]
const factions = [
  ...oddValues,
  'castle',
  'goonk',
  'rampart',
  'tower',
  'inferno',
  'necropolis',
  'dungeon',
  'stronghold',
  'fortress',
  'conflux',
  'unknown',
]
const languages = ['fr', 'en', undefined, null, 'de']

export default function* townBuildingSummaryCases() {
  for (const building of [undefined, null, {}])
    yield [
      `building ${building}`,
      (module) => module.buildingFunctionSummary(building, 'castle', 'fr'),
    ]
  for (const key of keys)
    for (const faction of factions)
      yield [
        `${String(key)} ${String(faction)}`,
        (module) =>
          languages.map((language) =>
            module.buildingFunctionSummary({ key }, faction, language),
          ),
      ]
}
