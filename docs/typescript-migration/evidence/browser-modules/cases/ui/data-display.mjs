import '../../dom-environment.mjs'
import { speak } from '../../dom-inputs.mjs'
import { createRandom, oddValues, sample } from '../../inputs.mjs'

const texts = [...oddValues, 'Attack', '<b>"&\'</b>']
const numbers = [undefined, null, 0, 1, 7, 12, 1500, -3]
const flags = [true, false, undefined, null, 0, 1]
const served = (value, address) =>
  value.replaceAll(new URL('..', address).href, 'served:')
const listOf = (random, limit, create) =>
  Array.from({ length: random.next(limit + 1) }, create)

function costs(module, random) {
  const settings = sample(
    {
      resourceTypes: [
        undefined,
        [],
        [
          { key: 'gold', name: 'Gold' },
          null,
          { key: 'mithril', icon: 'm.png' },
        ],
      ],
      assets: [undefined, null, [], [{ path: 'm.png', url: 'blob:m' }]],
    },
    random,
  )
  const amounts = [...oddValues, 5, 20000, 1234567]
  return module.resourceCostMarkup({
    ...settings,
    values: random.next(12)
      ? listOf(random, 9, () => random.pick(amounts))
      : random.pick([undefined, null]),
  })
}

function stats(module, random) {
  const rows = listOf(random, 4, () =>
    sample({ name: texts, value: texts, icon: texts }, random),
  )
  return random.next(2)
    ? module.statGridMarkup(rows)
    : module.statGridMarkup(rows, sample({ label: texts }, random))
}

function creature(module, random) {
  const unit = sample(
    {
      attack: numbers,
      defense: numbers,
      damageMin: numbers,
      damageMax: numbers,
      health: numbers,
      speed: numbers,
      experienceRank: [...numbers, 1.5, '2'],
      inCombat: flags,
      currentHealth: numbers,
      shooter: flags,
      remainingShots: numbers,
      remainingRetaliations: numbers,
    },
    random,
  )
  const options = sample(
    {
      fields: [undefined, null, [], ['attack', 'speed'], ['remainingShots']],
      compact: flags,
      className: texts,
    },
    random,
  )
  return random.next(5)
    ? module.creatureStatsMarkup(unit, options)
    : module.creatureStatsMarkup(unit)
}

function comparison(module, random) {
  const rows = listOf(random, 4, () =>
    sample(
      {
        name: texts,
        short: texts,
        value: texts,
        gain: [undefined, null, {}, { label: '+3', tone: 'gain' }],
        progress: [undefined, null, { value: 3, buffer: 9, label: '<i>' }],
      },
      random,
    ),
  )
  return module.statComparisonMarkup({
    rows,
    ...sample({ label: texts }, random),
  })
}

const markups = {
  costs,
  stats,
  creature,
  comparison,
  rating: (module, random) =>
    module.ratingMarkup(
      sample({ value: texts, max: texts, label: texts }, random),
    ),
  chip: (module, random) =>
    module.chipMarkup(sample({ label: texts, tone: texts }, random)),
}

export default function* dataDisplayCases() {
  for (const name of [
    'resourceCostMarkup',
    'statGridMarkup',
    'ratingMarkup',
    'chipMarkup',
    'creatureStatsMarkup',
    'statComparisonMarkup',
  ])
    for (const value of [undefined, null, {}])
      yield [`${name} ${value}`, (module) => module[name](value)]
  for (const [name, draw] of Object.entries(markups))
    for (let seed = 1; seed <= 500; seed++)
      yield [
        `${name} ${seed}`,
        (module, address) => {
          const random = createRandom(seed)
          speak(random)
          return served(draw(module, random), address)
        },
      ]
}
