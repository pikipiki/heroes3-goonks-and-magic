import { series, speak } from '../dom-inputs.mjs'
import { createRandom, inEachLanguage, sample } from '../inputs.mjs'

const flags = [undefined, null, true, false]
const amounts = [undefined, null, 0, 1, 12, -1, 99]
const names = ['<Imp> & "b"', "L'elfe", '', null, undefined]

const createUnit = (random) => ({
  id: random.next(20),
  ...sample(
    {
      name: names,
      attack: amounts,
      defense: amounts,
      damageMin: amounts,
      damageMax: amounts,
      health: amounts,
      speed: amounts,
    },
    random,
  ),
})

const createCandidates = (random) =>
  Array.from({ length: random.next(5) }, (_item, slot) => ({
    slot,
    ...createUnit(random),
    available: random.pick(flags),
  }))

function createHenchman(random) {
  const unit = createUnit(random)
  return sample(
    {
      unit: [unit, unit, unit, null, undefined],
      level: amounts,
      rank: amounts,
      alive: flags,
      experience: amounts,
      nextLevel: amounts,
      stackExperienceEnabled: flags,
      stackExperience: amounts,
      canResurrect: flags,
      resurrectionCost: amounts,
      reviveAnywhere: flags,
      bannerEnabled: [true, true, false, undefined],
      bannerStyle: [undefined, null, -1, 0, 1, 5, 8, 9],
      canEquipBanner: flags,
      canEquipHeldBanner: flags,
      canReturnBanner: flags,
      returnToArmy: flags,
      replacementLossPercent: amounts,
      candidates: [undefined, null, createCandidates(random)],
    },
    random,
  )
}

function play(module, seed) {
  const random = createRandom(seed)
  speak(random)
  return Array.from({ length: 40 }, () => {
    const shown = []
    const hero = {
      henchman: createHenchman(random),
      picked: random.pick([undefined, null, 0, {}, true]),
    }
    const portrait = (unit) => {
      shown.push(unit)
      return `<i>${unit.id}</i>`
    }
    const options = sample(
      { portrait: [undefined, portrait], canAct: flags, pending: flags },
      random,
    )
    return [module.renderHenchmanSheet(hero, options), shown]
  })
}

export default function* henchmanCases() {
  for (const hero of [{}, { henchman: null }, { henchman: {} }])
    yield [
      `hero ${JSON.stringify(hero)}`,
      inEachLanguage((module) => module.renderHenchmanSheet(hero)),
    ]
  yield* series(300, play)
}
