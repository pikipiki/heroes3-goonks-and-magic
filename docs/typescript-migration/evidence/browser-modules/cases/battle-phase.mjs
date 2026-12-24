import { createRandom } from '../inputs.mjs'
import { drawPhase } from '../battle-inputs.mjs'

export default function* battlePhaseCases() {
  const random = createRandom(32)
  for (let index = 0; index < 40000; index++) {
    const state = drawPhase(random)
    yield [
      `phase ${JSON.stringify(state)}`,
      (module) => [
        module.battleCapabilities(state),
        module.battleTeamCapabilities(state),
      ],
    ]
  }
}
