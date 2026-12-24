import { createRandom } from '../inputs.mjs'
import { drawBonus, drawCreature } from '../creature-inputs.mjs'

const empty = [undefined, null, {}, { slot: 3 }, { name: 'Pile', count: 0 }]
const languages = ['fr', 'fr', 'en', undefined, 'de']

function similarRoster(random) {
  const model = {
    ...drawCreature(random),
    count: 20 + random.next(40),
    shooter: random.pick([true, false]),
    nativeFlags: null,
    combatTraits: {
      abilities: random.next(2) ? [drawBonus(random)] : [],
    },
  }
  const variant = (order) => ({
    ...model,
    id: order,
    slot: order,
    name: `Variante ${order}`,
    count: model.count + random.next(13) - 6,
    speed: model.speed + random.next(3),
  })
  return [
    variant(50),
    Array.from({ length: 7 }, (_unit, order) => variant(order)),
  ]
}

function anyRoster(random) {
  const length = random.pick([0, 3, 6, 7, 7, 7, 8])
  const full = random.next(2)
  const roster = Array.from({ length }, (_unit, order) =>
    !full && random.next(4) === 0
      ? random.pick(empty)
      : { ...drawCreature(random, order), count: 1 + random.next(60) },
  )
  const candidate = random.next(20)
    ? { ...drawCreature(random), slot: undefined }
    : random.pick(empty)
  return [candidate, random.next(30) ? roster : undefined]
}

function* faintStacks() {
  const stack = (id, physicalDamageBonus) => ({
    id,
    slot: id,
    key: 'none',
    name: `Pile ${id}`,
    count: 1,
    attack: 5,
    defense: 5,
    damageMin: 1,
    damageMax: 1,
    health: 1,
    speed: 8,
    physicalDamageBonus,
  })
  const maluses = [0, -90, -98, -98.5, -99, -99.5, -99.9, -100]
  for (const first of maluses)
    for (const second of maluses)
      for (const size of [0, 3, 7]) {
        const roster = Array.from({ length: size }, (_unit, id) =>
          stack(id, second),
        )
        yield [
          `faint ${first} ${second} ${size}`,
          (module) => module.adviseCreatureExchange(stack(9, first), roster),
        ]
      }
}

export default function* exchangeAdvisorCases() {
  yield* faintStacks()
  const random = createRandom(22)
  for (let index = 0; index < 20000; index++) {
    const [candidate, roster] = random.next(3)
      ? anyRoster(random)
      : similarRoster(random)
    const language = random.pick(languages)
    yield [
      `advice ${index}`,
      (module) => {
        const advice = module.adviseCreatureExchange(
          candidate,
          roster,
          language,
        )
        return [advice, roster?.indexOf(advice?.targetUnit)]
      },
    ]
  }
}
