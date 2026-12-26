import { createRandom, oddValues, sample } from '../inputs.mjs'

export default function* highScoreCases() {
  const random = createRandom(2)
  const fields = {
    name: ['Marie', ...oddValues],
    playerName: ['Marie', ...oddValues],
    queryId: oddValues,
    won: oddValues,
    campaign: oddValues,
    unranked: oddValues,
    completedScenarios: oddValues,
    days: oddValues,
    score: oddValues,
  }
  for (let index = 0; index < 20000; index++) {
    const score = sample(fields, random)
    const language = random.pick(['fr', 'en', 'de', undefined, null])
    yield [
      JSON.stringify(score),
      (module) => module.highScorePresentation(score, language),
    ]
  }
  for (const score of oddValues)
    yield [String(score), (module) => module.highScorePresentation(score)]
}
