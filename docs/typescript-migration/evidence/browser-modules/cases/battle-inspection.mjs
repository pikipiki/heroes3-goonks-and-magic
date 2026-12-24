import { createRandom, inEachLanguage } from '../inputs.mjs'
import { drawBattle } from '../battle-inputs.mjs'

export default function* battleInspectionCases() {
  const random = createRandom(33)
  const portrait = ({ stackId }) => `<img data-unit="${stackId}">`
  for (let index = 0; index < 10000; index++) {
    const state = drawBattle(random)
    const image = random.pick([undefined, portrait])
    yield [
      `inspection ${index}`,
      inEachLanguage((module) => [
        module.canInspectBattle(state),
        module
          .inspectionUnits(state)
          .map((unit) => state.battleUnits.indexOf(unit)),
        module.battleInspectionMarkup(state, image),
      ]),
    ]
  }
}
