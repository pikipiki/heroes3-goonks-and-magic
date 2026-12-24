import { describe, releaseScreen, series } from '../dom-inputs.mjs'
import { createRandom, oddValues, sample } from '../inputs.mjs'
import { playScreen, pressSomething, takeSteps } from '../screen-play.mjs'

const bonuses = ['{Fly}', 'Fast <1>', 'Strong', 'Weak']

function drawRanks({ next, pick }) {
  const flat = !next(5)
  const falling = next(4) ? 1 : -1
  const grow = (rank) => (flat ? 0 : falling * rank * next(3))
  return Array.from({ length: pick([2, 3, 11, 11, 11]) }, (_rank, rank) => ({
    rank,
    threshold: rank * 1250,
    bonuses: pick([
      undefined,
      null,
      bonuses.slice(next(3), 1 + next(4)),
      bonuses.slice(0, 2),
    ]),
    stats: {
      attack: 21 + grow(rank),
      defense: 20 + grow(rank),
      damageMin: 10 + grow(rank),
      damageMax: 20 + grow(rank),
      health: 100 + grow(rank),
      speed: 7 + grow(rank),
    },
  }))
}

function spoil(ranks, { pick }) {
  const [first, second, ...others] = structuredClone(ranks)
  return pick([
    [first],
    [first, null],
    [first, { ...second, rank: 5 }],
    [first, { ...second, stats: undefined }],
    [first, { ...second, stats: { ...second.stats, speed: NaN } }],
    [first, { ...second, stats: { ...second.stats, health: '4' } }],
    [first, second, ...others, undefined],
    undefined,
    null,
    {},
  ])
}

function watchRadar() {
  const { prototype } = WeakMap
  const native = prototype.set
  const records = []
  prototype.set = function set(key, value) {
    if (value?.observer) records.push(value)
    return native.call(this, key, value)
  }
  return {
    release: () => (prototype.set = native),
    read: () =>
      records.map(({ model, disposed }) => [
        disposed,
        {
          ...model,
          series: model.series.map(({ valueFormatter, ...series }) => [
            series,
            model.metrics.map((_metric, dataIndex) =>
              valueFormatter(0, { dataIndex }),
            ),
          ]),
        },
      ]),
  }
}

function play(module, seed, address) {
  const random = createRandom(seed * 2654435)
  const { next, pick } = random
  return playScreen(
    '<div id="host"></div><div id="radar"></div>',
    async ({ stage, journal }) => {
      const [host, radarHost] = stage.children
      const radar = watchRadar()
      const drawn = drawRanks(random)
      const ranks = next(7) ? drawn : spoil(drawn, random)
      const selection = pick([
        undefined,
        null,
        {},
        { rank: 1 },
        { rank: 2 },
        { rank: 99 },
      ])
      journal.push(module.rankPreviewAvailable(ranks))
      const note = () => {
        journal.push(selection && { ...selection }, describe(stage))
        journal.push(radar.read())
      }
      const dispose = module.mountRankPreview(next(20) ? host : null, {
        ranks,
        currentRank: pick([0, 1, 1, 2, 10, 42]),
        ...sample(
          {
            language: ['fr', 'en'],
            unit: [
              null,
              { attack: 30, defense: 2, damageMin: 1, speed: NaN },
              { attack: 1, damageMax: 50, health: 400, speed: 12 },
            ],
            radarHost: [null, radarHost],
          },
          random,
        ),
        selection,
      })
      note()
      const press = () => {
        pressSomething(host, random)
        note()
      }
      const slide = (rank) => {
        const slider = host.querySelector('[data-rank-preview]')
        if (!slider) return
        slider.value = String(rank)
        slider.dispatchEvent(new Event('input', { bubbles: true }))
        note()
      }
      await takeSteps(9, random, [
        press,
        press,
        () => slide(next(11)),
        () => slide(next(3)),
        () => host.querySelector('[data-rank-panel]')?.click(),
      ])
      journal.push(dispose(), radar.read())
      radar.release()
      await releaseScreen(address)
    },
  )
}

const numbers = [...oddValues, 1234, 1234567, -98765.4321]

export default function* rankPreviewCases() {
  for (const french of [true, false, undefined])
    for (const value of numbers)
      yield [
        `number ${french} ${String(value)}`,
        (module) => module.rankNumberFormatter(french).format(value),
      ]
  for (const value of oddValues)
    yield [
      `ranks ${String(value)}`,
      (module) => module.rankPreviewAvailable(value),
    ]
  yield* series(400, play)
}
