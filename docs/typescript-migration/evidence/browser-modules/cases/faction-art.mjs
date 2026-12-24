import { oddValues } from '../inputs.mjs'

const towns =
  'castle rampart tower inferno necropolis dungeon stronghold fortress conflux goonk cove random'.split(
    ' ',
  )
const keys = [
  ...towns,
  ...towns.map((town) => `core:${town}`),
  'mod:sub:castle',
  'castle:other',
  '',
  undefined,
  null,
]

export default function* factionArtCases() {
  yield ['no faction', (module) => module.factionArtPaths()]
  yield ['no faction markup', (module) => module.factionArt()]
  yield ['null faction', (module) => module.factionArt(null)]
  for (const factionId of [...oddValues, '-1'])
    for (const key of keys) {
      const faction = { id: factionId, key }
      yield [
        `paths ${String(factionId)} ${key}`,
        (module) => module.factionArtPaths(faction),
      ]
      yield [
        `markup ${String(factionId)} ${key}`,
        (module) => {
          const [backdrop, crest] = module.factionArtPaths(faction)
          return [
            undefined,
            new Set(),
            new Set([backdrop]),
            new Set([crest]),
            new Set([backdrop, crest]),
          ].map((missing) => module.factionArt(faction, missing))
        },
      ]
    }
}
