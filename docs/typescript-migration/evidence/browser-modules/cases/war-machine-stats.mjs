import { createRandom, inEachLanguage, oddValues, sample } from '../inputs.mjs'

const amounts = [...oddValues, 7, 40, 1250, 3000]
const names = ['Ballista', 'Catapult', '<Tent> & "co"', undefined]
const flags = [true, false, undefined]
const statFields = {
  baseHealth: amounts,
  healing: amounts,
  damagePercent: amounts,
  manaPerRound: amounts,
  other: [3],
}
const equipmentFields = {
  name: names,
  slot: [12, 13, 14, 16, 17, undefined],
  icon: [31, 0, undefined, null, 2.5],
}

export default function* warMachineCases() {
  const random = createRandom(14)
  const stats = () =>
    random.next(6) ? sample(statFields, random) : random.pick([undefined, null])
  const machine = () => ({
    ...sample(
      {
        name: names,
        level: amounts,
        count: amounts,
        artifact: [3, 4, undefined, null, '4'],
        discard: [4, undefined, null],
        active: flags,
        fieldOnly: flags,
      },
      random,
    ),
    stats: stats(),
  })
  const list = (make, limit) => Array.from({ length: random.next(limit) }, make)
  for (let index = 0; index < 5000; index++) {
    const [current, next] = [stats(), stats()]
    yield [
      `stats ${index}`,
      inEachLanguage((module) => module.warMachineStatsMarkup(current, next)),
    ]
    const machines = list(machine, 5)
    const options = random.pick([
      undefined,
      {},
      {
        canChange: random.pick(flags),
        equipped: list(() => sample(equipmentFields, random), 6),
      },
    ])
    yield [
      `machines ${index}`,
      inEachLanguage((module) => module.warMachinesMarkup(machines, options)),
    ]
  }
}
