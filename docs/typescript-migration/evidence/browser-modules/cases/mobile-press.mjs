import { createRandom } from '../inputs.mjs'
import { createPressPage } from '../press-inputs.mjs'
import { settle } from '../virtual-clock.mjs'

async function play(module, seed, steps, install) {
  const random = createRandom(seed)
  const page = createPressPage(random)
  try {
    const extra = install(module, page, random)
    for (let index = 0; index < steps; index++) {
      page.step()
      if (random.next(12) === 0) extra?.()
    }
    return page.journal
  } finally {
    page.close()
    await settle()
  }
}

function bindButtons(module, { buttons, journal, clock }, random) {
  for (const button of buttons.slice(0, 4))
    module.bindPress(
      button,
      () => journal.push(['activated', button.id]),
      ...(random.next(9) ? [{ clock }] : []),
    )
}

function protectPage(module, page, random) {
  const { root, buttons, journal, clock, document, window } = page
  const contextual = random.next(3)
  const touches = module.protectTouchClicks(root, {
    clock,
    ...(contextual ? { context: () => root.dataset.sheet } : {}),
  })
  if (random.next(2))
    bindButtons(module, { ...page, buttons: buttons.slice(4) }, random)
  return () => {
    if (random.next(3) === 0) touches.cancel()
    const event = new window.KeyboardEvent('keydown', {
      key: random.pick(['Enter', ' ', 'a']),
    })
    if (random.next(2)) random.pick(buttons).dispatchEvent(event)
    module.notifyProtectedKeyboardActivation(
      random.pick([root, document]),
      event,
    )
    journal.push('keyboard')
  }
}

function* releases() {
  const random = createRandom(91)
  for (let index = 0; index < 20000; index++) {
    const amounts = [0, 0, 0, 5, 6, 6.5, 7, -6, -7]
    const before = { left: 10, top: 20, width: 80, height: 40, revision: 0 }
    const now = { left: 10, top: 20, width: 80, height: 40 }
    for (const name of Object.keys(now)) now[name] += random.pick(amounts)
    const inside = random.next(8) > 0
    const button = {
      isConnected: random.next(12) > 0,
      disabled: random.next(12) === 0,
      getBoundingClientRect: () => now,
      contains: (node) => node === 'inside',
      ownerDocument: {
        defaultView: null,
        elementFromPoint: (left, top) => (inside ? 'inside' : [left, top]),
      },
    }
    before.revision = random.next(12) ? 0 : 1
    const point = {
      clientX: random.pick([9, 10, 40, 90, 91, 96, 97]),
      clientY: random.pick([19, 20, 40, 60, 61]),
    }
    yield [
      `release ${index}`,
      (module) => module.releasedOnSameButton(button, before, point),
    ]
  }
}

export default function* mobilePressCases() {
  yield* releases()
  for (let seed = 1; seed <= 1500; seed++) {
    yield [`bound ${seed}`, (module) => play(module, seed, 60, bindButtons)]
    yield [`page ${seed}`, (module) => play(module, seed, 60, protectPage)]
  }
}
