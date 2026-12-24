import { combinations, createRandom, oddValues, sample } from '../inputs.mjs'

const sides = [36, 48, 72, 108, 144, 180, 216, 252, ...oddValues]
const languages = [true, false, undefined]

const outcomeOrErrorName = (action) => {
  try {
    return action()
  } catch (error) {
    return error.name
  }
}

function* sizesAndPlayers() {
  for (const size of combinations({ width: sides, height: sides }))
    yield [JSON.stringify(size), (module) => module.scenarioSize(size)]
  for (const value of oddValues) {
    yield [
      `size ${value}`,
      (module) => outcomeOrErrorName(() => module.scenarioSize(value)),
    ]
    yield [
      `details ${value}`,
      (module) => outcomeOrErrorName(() => module.scenarioDetails(value)),
    ]
  }
  for (const { humans, computers, french } of combinations({
    humans: oddValues,
    computers: oddValues,
    french: languages,
  }))
    yield [
      String([humans, computers, french]),
      (module) => module.playerBreakdown(humans, computers, french),
    ]
}

export default function* scenarioDetailCases() {
  yield* sizesAndPlayers()
  const random = createRandom(4)
  const seats = [0, 1, 2, 3, 8, ...oddValues]
  const fields = {
    width: sides,
    height: sides,
    players: seats,
    castleChoices: seats,
    humanSeats: seats,
    humans: seats,
  }
  for (let index = 0; index < 60000; index++) {
    const scenario = sample(fields, random)
    if (random.next(2)) scenario.height = scenario.width
    const french = random.pick(languages)
    yield [
      JSON.stringify([scenario, french]),
      (module) => module.scenarioDetails(scenario, french),
    ]
  }
}
