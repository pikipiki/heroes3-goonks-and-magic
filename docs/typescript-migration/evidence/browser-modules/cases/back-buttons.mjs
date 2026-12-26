import '../dom-environment.mjs'
import { describe, onStage, releaseScreen, series } from '../dom-inputs.mjs'
import { createRandom } from '../inputs.mjs'

const pages = [
  '<button type="button">Back</button>',
  '<button type="button" class="mobile-close" aria-label="Close">×</button>',
  '<header><h2>Town</h2><button type="button" data-ui="back">Back</button></header>',
  '',
]

function play(module, seed) {
  const random = createRandom(seed)
  return onStage(random.pick(pages) + random.pick(pages), (stage) => {
    const release = random.next(2)
      ? module.standardizeBackButtons(stage)
      : module.standardizeBackButtons()
    const journal = [describe(stage)]
    stage.insertAdjacentHTML('beforeend', random.pick(pages))
    journal.push(module.normalizeReturnControls(stage), describe(stage))
    journal.push(release(), release(), describe(stage))
    return journal
  })
}

export default function* backButtonsCases() {
  yield ['names', (module) => Object.keys(module).sort()]
  yield ['wrong scope', (module) => module.standardizeBackButtons(null)]
  yield* series(150, play)
  yield ['release', (module, address) => releaseScreen(address)]
}
