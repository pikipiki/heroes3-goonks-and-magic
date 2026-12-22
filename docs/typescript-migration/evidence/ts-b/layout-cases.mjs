import {
  TOWN_SITES,
  factionPortraitBuildings,
} from '../../../../web/town-portrait.mjs'
import { townBuildingArt } from '../../../../web/town/building-art.mjs'
import { createRandom, oddValues } from './inputs.mjs'
import { factions, keys } from './data-cases.mjs'

const viewports = [
  [320, 344],
  [360, 427],
  [430, 635],
  [472, 279],
  [324, 320],
  [780, 768],
  [90, 80],
]
const words =
  'Hall Salle des Gardes Portal of Glory Améliorée é  \n Tour'.split(' ')
const measures = [undefined, null, (text) => text.length * 7.3, () => 0]

function townRecords(faction) {
  const available =
    faction === 'goonk'
      ? TOWN_SITES.flatMap((site) => site[1])
      : Object.keys(townBuildingArt[faction])
  return [...new Set(available)].map((key, index) => ({
    id: index,
    baseId: index,
    upgradeId: -1,
    key: `core:${key}`,
    built: true,
  }))
}

function* labels() {
  const captions = [undefined, '', 'Named']
  for (const key of keys)
    for (const faction of ['castle', 'goonk', undefined])
      for (const language of ['fr', 'en', undefined])
        for (const label of captions)
          for (const name of captions)
            yield [
              JSON.stringify([key, faction, language, label, name]),
              (module) =>
                module.townBuildingLabel(
                  { key, label, name },
                  faction,
                  language,
                ),
            ]
}

function* captions() {
  const random = createRandom(5)
  for (let index = 0; index < 5000; index++) {
    const text = Array.from({ length: random.next(7) }, () =>
      random.pick(words),
    ).join(' ')
    const width = random.next(140)
    const measure = random.pick([undefined, measures[2]])
    yield [
      `${width} ${text}`,
      (module) => module.wrapTownBuildingLabel(text, width, measure),
    ]
  }
  for (const text of oddValues)
    yield [String(text), (module) => module.wrapTownBuildingLabel(text, 20)]
}

function* realTowns() {
  for (const faction of factions)
    for (const [width, height] of viewports)
      for (const language of ['fr', 'en'])
        for (const measure of measures) {
          const buildings = factionPortraitBuildings(
            width,
            height,
            townRecords(faction),
            faction,
          )
          yield [
            `${faction} ${width}x${height} ${language}`,
            (module) =>
              module.denseTownBuildings(
                width,
                height,
                buildings,
                faction,
                language,
                measure,
              ),
          ]
        }
}

function* randomTowns() {
  const random = createRandom(6)
  for (let index = 0; index < 4000; index++) {
    const faction = random.pick([...factions, 'other'])
    const buildings = Array.from(
      { length: random.next(12) },
      (_unused, order) => ({
        order,
        key: random.pick(keys),
        artKey: random.pick(['tavern', 'castle', 'grail', 'horde1', undefined]),
        w: 1 + random.next(1600) / 10,
        h: 1 + random.next(1400) / 10,
        ...(random.next(3) ? {} : { layoutLabels: ['', random.pick(words)] }),
        ...(random.next(3) ? {} : { name: random.pick(words) }),
      }),
    )
    const [width, height] = [60 + random.next(500), 60 + random.next(500)]
    yield [
      `random ${index}`,
      (module) => [
        module.denseTownBuildings(width, height, buildings, faction),
        buildings,
      ],
    ]
  }
}

export const layoutCases = {
  *'town-building-layout'() {
    yield* labels()
    yield* captions()
    yield* realTowns()
    yield* randomTowns()
  },
}
