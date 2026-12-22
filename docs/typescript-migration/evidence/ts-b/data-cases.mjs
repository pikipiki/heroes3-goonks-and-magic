import { combinations, createRandom, oddValues, sample } from './inputs.mjs'

const call =
  (name, ...values) =>
  (module) =>
    module[name](...values)
const constant = (name) => [name, (module) => module[name]]
const buildingKeys =
  'villageHall townHall cityHall capitol marketplace resourceSilo fort citadel castle tavern blacksmith shipyard ship grail extraCapitol horde1 horde1Upgr mageGuild1 mageGuild5 dwellingLvl1 dwellingUpLvl7 dwellingUp2Lvl3 dwellingLvl8 special0 special1 special2 special3 special4 special5 special12 other'.split(
    ' ',
  )
export const factions =
  'castle rampart tower inferno necropolis dungeon stronghold fortress conflux goonk'.split(
    ' ',
  )
export const keys = [
  ...buildingKeys,
  ...buildingKeys.map((key) => `core:${key}`),
  'core:mod:special1',
  'core:',
  'a\nb:tavern',
  'core:tav\nern',
  ...oddValues,
]

function* gameText() {
  const random = createRandom(1)
  for (const value of [...oddValues, {}, [], ['{x}'], 12n])
    yield [String(value), call('plainGameText', value)]
  for (let index = 0; index < 20000; index++) {
    const text = random.text('{}{}ab \n', 14)
    yield [text, call('plainGameText', text)]
  }
}

function* runtimeManifest() {
  const digest = '0123456789abcdef'
  const names = [
    `vcmiclient.${digest}.wasm`,
    'vcmiclient.ffffffffffffffff.wasm',
    'vcmiclient.wasm',
    `x/vcmiclient.${digest}.wasm`,
    `vcmiclient.${digest}.wasm\n`,
    ...oddValues,
  ]
  const engines = [
    ...combinations({
      wasm: names,
      sha256: [
        digest.repeat(4),
        'f'.repeat(64),
        'abc',
        digest.repeat(4).toUpperCase(),
        ...oddValues,
      ],
    }),
  ]
  const urls = [
    ...names.map((name) => `./${name}`),
    `./a/${names[0]}?v=1#cache`,
    'http://[',
    `https://host.test/${names[0]}`,
    ...oddValues,
  ]
  for (const engine of engines)
    for (const url of urls)
      for (const origin of ['https://example.test/game/', 'invalid'])
        yield [
          JSON.stringify([engine, url, origin]),
          (module) => {
            const result = module.assertRuntimeManifest({ engine }, url, origin)
            return [result === engine, result]
          },
        ]
  for (const manifest of [
    ...oddValues,
    {},
    ...oddValues.map((engine) => ({ engine })),
  ])
    yield [
      String(manifest),
      call('assertRuntimeManifest', manifest, urls[0], 'https://example.test/'),
    ]
}

function* cheatCodes() {
  yield constant('cheatCodes')
  const states = combinations({
    cheatReady: [true, false, undefined],
    cheatsAllowed: [true, false, undefined],
    heroName: ['Orrin', '', undefined],
    townName: ['Bubu', '', undefined],
    selectedTownName: ['Bubu', '', undefined],
  })
  for (const state of [undefined, ...states])
    for (const target of ['hero', 'town', 'player', undefined])
      yield [
        JSON.stringify([target, state]),
        call('unavailableReason', { target }, state),
      ]
}

function* highScore() {
  const random = createRandom(2)
  const fields = {
    name: ['Marie', ...oddValues],
    playerName: ['Marie', ...oddValues],
    queryId: oddValues,
    won: oddValues,
    campaign: oddValues,
    unranked: oddValues,
    completedScenarios: oddValues,
    days: oddValues,
    score: oddValues,
  }
  for (let index = 0; index < 20000; index++) {
    const score = sample(fields, random)
    const language = random.pick(['fr', 'en', 'de', undefined, null])
    yield [
      JSON.stringify(score),
      call('highScorePresentation', score, language),
    ]
  }
}

function* scenarioTitle() {
  const random = createRandom(3)
  const titles = [undefined, '', 'Château d’été', 'Герои', 'Ãåðîè 3', null, 7]
  for (let index = 0; index < 20000; index++)
    titles.push(random.text('ÀÿãåðîèéàçÖ×÷aZ 3Гд', 12))
  for (const title of titles) {
    yield [String(title), call('scenarioTitle', title)]
    yield [
      `save ${title}`,
      call('savedGameTitle', { scenario: title, name: random.pick(oddValues) }),
    ]
  }
  for (const save of [...oddValues, {}, { name: 'Tour 4' }])
    yield [String(save), call('savedGameTitle', save)]
  for (const name of [
    '000 - Château Goonk',
    'Goonks',
    'Goonks Online',
    'goonks',
    ...oddValues,
  ])
    yield [String(name), call('isVisibleScenario', { name })]
}

function* scenarioDetails() {
  const random = createRandom(4)
  const sides = [36, 48, 72, 108, 144, 180, 216, 252, ...oddValues]
  for (const size of combinations({ width: sides, height: sides }))
    yield [JSON.stringify(size), call('scenarioSize', size)]
  for (const values of combinations({
    humans: oddValues,
    computers: oddValues,
    french: [true, false, undefined],
  }))
    yield [
      JSON.stringify(values),
      call('playerBreakdown', values.humans, values.computers, values.french),
    ]
  const fields = {
    width: sides,
    height: sides,
    players: oddValues,
    castleChoices: oddValues,
    humanSeats: oddValues,
    humans: oddValues,
  }
  for (let index = 0; index < 60000; index++) {
    const scenario = sample(fields, random)
    if (random.next(2)) scenario.height = scenario.width
    yield [
      JSON.stringify(scenario),
      call('scenarioDetails', scenario, random.pick([true, false, undefined])),
    ]
  }
}

function* buildingSummary() {
  for (const key of keys)
    for (const faction of [...factions, ...oddValues])
      for (const language of ['fr', 'en', 'de', undefined, null])
        yield [
          JSON.stringify([key, faction, language]),
          call('buildingFunctionSummary', { key }, faction, language),
        ]
}

function* factionArt() {
  const towns = [
    ...factions,
    ...factions.map((name) => `core:${name}`),
    'core:other',
    ':',
    '',
    undefined,
    null,
  ]
  yield ['no faction', call('factionArtPaths')]
  yield ['no faction markup', call('factionArt')]
  for (const key of towns)
    for (const factionId of [...oddValues, '-1'])
      for (const missing of [
        undefined,
        new Set(['./web/h3-theme/stone.png']),
        new Set([
          './web/town/castle/structures/castle.webp',
          './web/h3-theme/random-castle.svg',
        ]),
      ]) {
        const faction = { id: factionId, key }
        yield [JSON.stringify(faction), call('factionArtPaths', faction)]
        yield [JSON.stringify(faction), call('factionArt', faction, missing)]
      }
}

export const dataCases = {
  'game-text': gameText,
  'runtime-manifest': runtimeManifest,
  'cheat-codes': cheatCodes,
  'high-score-presentation': highScore,
  'scenario-title': scenarioTitle,
  'scenario-details': scenarioDetails,
  'town-building-sizes': () => [constant('buildingSizes')],
  'town/eighth/building-art': () => [constant('eighthTownArt')],
  'town-building-summary': buildingSummary,
  'faction-art': factionArt,
}
