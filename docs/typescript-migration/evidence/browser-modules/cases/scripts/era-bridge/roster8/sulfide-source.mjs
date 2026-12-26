import { createRandom } from '../../../../inputs.mjs'
import { attempt } from '../attempt.mjs'

const reviewed = [
  ['ResGen_Type', '3'],
  ['ResGen_Amount', '1'],
  ['Flags', '-2147483493'],
  ['Level', '6'],
  ['Spell effect', '8'],
  ['Attack effect', '4'],
  ['Resistance effect', '15'],
  ['Fearless', '1'],
  ['Sktransformer', '68'],
  ['Poison', '100'],
  ['Aging', '100'],
  ['Paralyze', '100'],
  ['ParalyzeChance', '3'],
  ['isHellHydra', '1'],
]
const spellNames = [
  (spell) => `core:spell${spell}`,
  (spell) => `core:spell${spell}`,
  (spell) => (spell === 73 ? 'disease' : `core:${spell}`),
  (spell) => (spell === 80 ? undefined : `core:${spell}`),
  () => null,
  undefined,
]

function damage(rows, { next, pick }) {
  const place = next(rows.length)
  const row = rows[place]
  const changes = [
    () => rows.splice(place, 1),
    () => rows.push([...row]),
    () => rows.splice(place, 1, pick(rows)),
    () => (row[1] = pick(['', '7', 'x', undefined, `${row[1]}.0`, '0x3'])),
    () => (row[0] = pick(['toString', 'level', '', '__proto__'])),
    () => row.push('more'),
  ]
  pick(changes)()
}

function drawText(random) {
  const { next, pick } = random
  const rows = reviewed.map((row) => [...row])
  if (next(2)) rows.sort(() => next(3) - 1)
  if (!next(3)) damage(rows, random)
  const equals = pick(['=', ' = ', '=\t'])
  const lines = rows.map((row) => row.filter((cell) => cell !== undefined))
  const text = lines.map((row) => row.join(equals)).join(pick(['\n', '\r\n']))
  return pick(['', '\n', '  ']) + text + pick(['', '\n', '\r\n\r\n'])
}

export default function* sulfideCases() {
  yield [
    'constants',
    ({ SOURCE_SULFIDE_CONTRACT: contract, SULFIDE_REGENERATION: values }) => [
      contract,
      values,
      Object.isFrozen(values),
    ],
  ]
  yield [
    'options absent',
    (module) => attempt(() => module.reviewedSulfide('')),
  ]
  const random = createRandom(83)
  const { next, pick } = random
  for (let index = 0; index < 12_000; index++) {
    const text = drawText(random)
    const sourceId = next(25) ? 339 : pick(['339', 338, undefined])
    const contract = next(25) ? 'source-sulfide-dragon-v1' : pick(['', null])
    const resolver = next(4) ? 0 : next(spellNames.length)
    yield [
      JSON.stringify([text, sourceId, contract, resolver]),
      (module) => {
        const asked = []
        const resolveSpell =
          spellNames[resolver] &&
          ((spell) => {
            asked.push(spell)
            return spellNames[resolver](spell)
          })
        const options = { sourceId, contract, resolveSpell }
        const result = attempt(() => module.reviewedSulfide(text, options))
        const values = result.source?.regeneration.values
        return [
          result,
          asked,
          JSON.stringify(result),
          values === module.SULFIDE_REGENERATION,
          values && Object.isFrozen(values),
        ]
      },
    ]
  }
}
