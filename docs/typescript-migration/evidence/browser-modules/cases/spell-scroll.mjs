import { createRandom } from '../inputs.mjs'

function drawBook(random) {
  return {
    page: random.pick([0, 0, 1, 2, 3, undefined, null]),
    pages: random.pick([1, 2, 3, 4, 4, undefined, 0]),
    school: random.pick([0, 0, 0, 0, 1]),
    combatSpells: random.pick([false, false, false, true]),
    inCombat: random.pick([false, false, false, false, true, undefined]),
    scrollable: random.pick([undefined, undefined, undefined, true]),
    spells: random.next(10)
      ? Array.from({ length: random.next(4) }, () => ({
          id: random.pick([1, 2, 3, 4, 5, 6, undefined, null]),
          name: random.pick(['Bless', 'Haste', 'Slow']),
        }))
      : random.pick([undefined, null]),
  }
}

const drawStep = (random, followed) => ({
  action: random.pick([
    'accept',
    'accept',
    'accept',
    'accept',
    'choose',
    'reset',
  ]),
  followed,
  identity: random.pick([1, 1, 1, 1, 1, 2]),
  book: drawBook(random),
  nativePage: random.next(4),
})

async function playScroll(module, steps) {
  const log = []
  let page = 0
  const scroll = module.createSpellScroll((action, direction) => {
    page += direction
    log.push(['command', action, direction])
  })
  for (const { action, followed, identity, book, nativePage } of steps) {
    if (action === 'reset') scroll.reset()
    if (action === 'choose')
      scroll.choose({ id: 1, nativePage }, () => log.push(['cast', nativePage]))
    if (action === 'accept')
      log.push(
        scroll.accept(
          followed ? { ...book, ...followed, page } : book,
          identity,
        ),
      )
    await null
    await null
    log.push(action)
  }
  return log
}

export default function* spellScrollCases() {
  const random = createRandom(35)
  const native = { pages: 4, school: 0, inCombat: false, combatSpells: false }
  for (let index = 0; index < 20000; index++) {
    const followed = index % 2 ? native : null
    const steps = Array.from({ length: 14 }, () => drawStep(random, followed))
    yield [`sequence ${index}`, (module) => playScroll(module, steps)]
  }
}
