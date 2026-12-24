import { createRandom } from '../../../../inputs.mjs'
import { attempt } from '../attempt.mjs'

const layouts = {
  creatureBankNarrow: {
    attackerUnits: [57, 61, 90, 93, 96, 125, 129],
    defenderUnits: [15, 185, 172, 2, 100, 87, 8],
    obstaclesAllowed: false,
  },
  creatureBankWide: { defenderUnits: [14, 184, 172, 2, 100, 86, 8] },
}
const byNative = new Map([
  ['core:pikeman', { doubleWide: false }],
  ['core:cavalier', { doubleWide: true }],
  ['core:gog', {}],
])
const natives = ['core:pikeman', 'core:cavalier', 'core:gog', 'core:none', '']

const list = (length, draw) => Array.from({ length }, draw)

function drawGuardians({ next, pick }) {
  const full = next(3)
  const type = list(7, () => (full || next(3) ? next(3) : -1))
  const count = list(7, (_value, slot) => (slot < 4 || next(3) ? next(9) : 0))
  if (!next(60)) type.length = 6
  if (!next(60)) count.push(1)
  if (!next(20)) type[next(6)] = pick([3, 4])
  return { type, count }
}

const drawPlace = ({ next, pick }) =>
  next(60) ? 1 + next(15) : pick(['12', 0, 16, 17, 187, 'x', -1, 1.5, null])

function drawPlacement(random) {
  const { next, pick } = random
  const side = () => list(next(30) ? 7 : 6, () => drawPlace(random))
  return {
    isBank: next(20) ? true : pick([false, undefined, 'true']),
    attackers: next(40) ? side() : null,
    defenders: side(),
  }
}

function drawBank(random) {
  const { next } = random
  const shared = drawGuardians(random)
  const states = list(next(5), () => ({
    guardians: next(3) ? structuredClone(shared) : drawGuardians(random),
  }))
  return {
    states,
    ...(next(4) ? {} : { troopPlacement: drawPlacement(random) }),
  }
}

export default function* guardSlotCases() {
  const random = createRandom(61)
  const { next, pick } = random
  const modes = [
    [],
    [{}],
    [{ mode: 'strict' }],
    [{ mode: 'native-original-slots' }],
    [{ mode: 'native-original-slots' }],
    [{ mode: 'other' }],
  ]
  for (let index = 0; index < 25_000; index++) {
    const bank = drawBank(random)
    const options = pick(modes)
    yield [
      JSON.stringify([bank, options]),
      (module) => {
        const given = structuredClone(bank)
        const table = structuredClone(layouts)
        const slots = attempt(() =>
          module.compileEraBankGuardSlots(given, ...options),
        )
        const layout = attempt(() =>
          module.resolveEraBankGuardLayout(index % 90, given, {
            resolveCreature: (creature) => natives[creature],
            byNative,
            layouts: table,
          }),
        )
        return [slots, layout, given, table]
      },
    ]
  }
  const banks = [
    {},
    { states: null },
    { states: [{}] },
    { states: [{ guardians: {} }] },
    { states: [{ guardians: { type: [], count: next(3) } }] },
  ]
  for (const bank of banks)
    yield [
      JSON.stringify(bank),
      (module) => attempt(() => module.compileEraBankGuardSlots(bank)),
    ]
}
