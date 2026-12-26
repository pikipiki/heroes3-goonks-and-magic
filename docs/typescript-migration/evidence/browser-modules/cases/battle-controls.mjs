import { createRandom } from '../inputs.mjs'
import { createPressPage } from '../press-inputs.mjs'
import { settle } from '../virtual-clock.mjs'

async function play(module, seed) {
  const random = createRandom(seed)
  const page = createPressPage(random)
  const { root, journal, document } = page
  try {
    const controls = module.protectBattleControls(root)
    for (let index = 0; index < 60; index++) {
      page.step()
      if (random.next(20) === 0) controls.cancel()
    }
    const link = document.querySelector('link')
    return [journal, link.rel, link.href.split('/').slice(-2)]
  } finally {
    page.close()
    await settle()
  }
}

export default function* battleControlsCases() {
  for (let seed = 1; seed <= 3000; seed++)
    yield [`controls ${seed}`, (module) => play(module, seed)]
}
