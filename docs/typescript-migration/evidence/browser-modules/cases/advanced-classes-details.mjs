import { readFileSync } from 'node:fs'
import { createRandom, sample } from '../inputs.mjs'

const source = readFileSync(
  new URL(
    '../../../../../src/browser/advanced-classes-names.mts',
    import.meta.url,
  ),
  'utf8',
)
const keysOf = (name) => {
  const [, block] = source.split(`const ${name}:`)
  const [entries] = block.split('\n}')
  return entries.match(/\b[a-z]\w*(?=:)/gi)
}
const setKeys = keysOf('setNames')
const statKeys = keysOf('statNames')
const words = [
  ...statKeys,
  ...keysOf('uniqueEffects'),
  'extraCast',
  'extraAttack',
  'unknown',
]
const nameOfError = (action) => {
  try {
    return action()
  } catch (error) {
    return error.name
  }
}
const amounts = [100, 50, 25, 1, 0, -1, -30, 12.5, 1000]
const pieceFields = {
  equipped: [true, false],
  owned: [true, false],
}

export default function* advancedClassesCases() {
  const random = createRandom(35)
  const { next, pick } = random
  const drawEffects = () =>
    pick([
      undefined,
      null,
      [],
      ...Array(9).fill(
        Array.from({ length: 1 + next(4) }, () => ({
          key: pick(words),
          amount: pick(amounts),
        })),
      ),
    ])
  for (const key of words)
    for (const amount of amounts)
      for (const french of [true, false]) {
        const effect = [{ key, amount }]
        yield [
          `effect ${key} ${amount} ${french}`,
          (module) => [
            module.careerEffectsMarkup({ stats: effect }, french),
            module.artifactSetsMarkup(
              [{ key: 'wizard', equipped: 1, pieces: [], active: effect }],
              french,
            ),
          ],
        ]
      }
  for (let role = -1; role < 40; role++)
    yield [
      `role ${role}`,
      (module) =>
        [true, false].map((french) =>
          module.careerEffectsMarkup({ role }, french),
        ),
    ]
  for (const career of [undefined, null, {}])
    yield [
      `career ${career}`,
      (module) => module.careerEffectsMarkup(career, true),
    ]
  yield [
    'unknown names',
    (module) => [
      nameOfError(() =>
        module.artifactSetsMarkup([{ key: 'none', pieces: [] }], true),
      ),
      nameOfError(() =>
        module.careerEffectsMarkup({ growth: ['none'] }, false),
      ),
    ],
  ]
  for (let index = 0; index < 4000; index++) {
    const active = drawEffects()
    const sets = Array.from({ length: next(4) }, () => ({
      key: pick(setKeys),
      equipped: next(5),
      pieces: Array.from({ length: next(4) }, () => ({
        name: pick(['<Book>', 'Orb', 'Sword of Judgement']),
        ...sample(pieceFields, random),
      })),
      active,
      next: pick([
        drawEffects(),
        active,
        [...(active ?? []), ...(drawEffects() ?? [])],
      ]),
      nextCount: next(6),
    }))
    const career = sample(
      {
        role: [0, 1, 2, 3, 4, 5, 6, 7],
        stats: [drawEffects()],
        growth: [
          undefined,
          null,
          [],
          [pick(statKeys)],
          [pick(statKeys), 'attack'],
        ],
      },
      random,
    )
    const french = pick([true, false])
    yield [`draw ${index}`, (module) => module.artifactSetsMarkup(sets, french)]
    yield [
      `career ${index}`,
      (module) => module.careerEffectsMarkup(career, french),
    ]
  }
}
