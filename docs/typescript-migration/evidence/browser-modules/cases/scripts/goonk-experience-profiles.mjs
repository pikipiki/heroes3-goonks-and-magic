import { createRandom } from '../../inputs.mjs'

const names = ['adibou', 'paingpaing', 'bobope', 'x', '']

function creature(random) {
  const upgrades = random.pick([undefined, null, [], ['royal'], ['a', 'b']])
  return {
    level: random.pick([1, 2, 3, 4, 5, 6, 7, 7, 7, 0, 8]),
    faction: random.pick(['goonk', 'goonk', 'castle', undefined]),
    ...(random.next(3) ? { upgrades } : {}),
  }
}

export default function* goonkExperienceProfileCases() {
  const random = createRandom(27)
  for (let index = 0; index < 10_000; index++) {
    const single = creature(random)
    yield [
      JSON.stringify(single),
      (module) => module.levelExperienceProfile(single),
    ]
    const creatures = Object.fromEntries(
      names
        .filter(() => random.next(2))
        .map((name) => [name, creature(random)]),
    )
    const kept = Object.fromEntries(
      names
        .filter(() => !random.next(4))
        .map((name) => ['goonk:' + name, random.pick([{ kept: 1 }, null])]),
    )
    yield [
      JSON.stringify([kept, creatures]),
      (module) => {
        const profiles = structuredClone(kept)
        const result = module.addGoonkExperienceProfiles(profiles, creatures)
        return [result === profiles, Object.entries(result)]
      },
    ]
  }
}
