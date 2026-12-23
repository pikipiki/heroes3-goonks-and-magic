import { createRandom, oddValues } from '../inputs.mjs'

const creatures = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 30]
const counts = [1, 1, 2, 5, 8, 20, 4000, 0, -1, 1.5]

function army(random, heroId) {
  const slots = Array.from({ length: random.next(10) }, () => {
    const unusual = !random.next(30)
    if (!random.next(10)) return random.pick([null, undefined])
    return {
      id: random.pick(unusual ? oddValues : creatures),
      count: random.pick(unusual ? oddValues : counts),
    }
  })
  return {
    id: heroId,
    ...(random.next(12)
      ? { slots }
      : { slots: random.pick([null, undefined]) }),
    ...(random.next(4)
      ? { needsLastStack: random.pick([true, true, false, 1, 0, '', 'yes']) }
      : {}),
  }
}

export default function* armyTransferCases() {
  const heroes = [...oddValues, {}, { id: 1 }, { id: 1, slots: [] }]
  for (const from of heroes)
    for (const destination of heroes)
      yield [
        JSON.stringify([from, destination]),
        (module) => module.bulkTransferSummary(from, destination),
      ]
  const random = createRandom(12)
  for (let index = 0; index < 200000; index++) {
    const from = army(random, random.pick([1, 1, 2, NaN]))
    const destination = army(random, random.pick([2, 3, 3, NaN]))
    yield [
      JSON.stringify([from, destination]),
      (module) => [
        module.bulkTransferSummary(from, destination),
        from,
        destination,
      ],
    ]
  }
}
