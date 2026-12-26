import { createRandom } from '../inputs.mjs'
import { createPressPage } from '../press-inputs.mjs'
import { settle, stubGlobals } from '../virtual-clock.mjs'

async function play(module, seed) {
  const random = createRandom(seed)
  const page = createPressPage(random)
  const { root, journal, clock } = page
  const restore = stubGlobals({ performance: { now: clock } })
  const options = {}
  if (random.next(3)) options.context = () => root.dataset.sheet
  if (random.next(2)) options.clock = clock
  if (random.next(3) === 0) options.nativeClick = true
  try {
    const activate = (button) => journal.push(['activated', button.id])
    const presses = module.protectMenuButtons(
      root,
      activate,
      ...(random.next(5) ? [options] : []),
    )
    for (let index = 0; index < 60; index++) {
      page.step()
      if (random.next(20) === 0) presses.cancel()
    }
    return journal
  } finally {
    restore()
    page.close()
    await settle()
  }
}

export default function* menuPressCases() {
  for (let seed = 1; seed <= 3000; seed++)
    yield [`menu ${seed}`, (module) => play(module, seed)]
}
