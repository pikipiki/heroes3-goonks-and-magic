import { createRandom, oddValues, sample } from '../inputs.mjs'
import { openPage, stableMarkup } from '../page-fixture.mjs'
import { settle } from '../virtual-clock.mjs'

const amounts = [
  ...oddValues,
  199,
  200,
  399,
  400,
  500,
  999,
  1000,
  1500.7,
  20000,
  'bad',
]
const heroFields = {
  id: [0, 1, 2, 3, '1', 1.5],
  index: [0, 4, 7, 'x', 2.5],
  name: ['Gem', 'Solmyr', 'Crag "<Hack>" & \'co\'', '', null, 5],
  movement: amounts,
  movementLimit: amounts,
  mana: amounts,
  manaLimit: amounts,
  hasSpellbook: [true, false, null],
}
const stateFields = {
  turn: [true, true, false, 1],
  heroId: [0, 1, 2, 3, '1'],
  heroName: ['Gem', 'Solmyr', '', null],
  movement: amounts,
  heroMana: amounts,
  heroManaLimit: amounts,
  heroHasSpellbook: [true, false],
}

function* texts() {
  const random = createRandom(17)
  for (const mana of amounts)
    for (const limit of amounts) {
      yield [
        `mana ${String(mana)} ${String(limit)}`,
        (module) =>
          [undefined, 'fr', 'en', 'de'].map((language) =>
            module.heroManaText(mana, limit, language),
          ),
      ]
      yield [
        `band ${String(mana)} ${String(limit)}`,
        (module) =>
          module.movementBand({ movement: mana, movementLimit: limit }),
      ]
    }
  for (let index = 0; index < 20000; index++) {
    const state = sample(stateFields, random)
    if (random.next(4))
      state.heroes = Array.from({ length: random.next(4) }, () =>
        sample(heroFields, random),
      )
    const language = random.pick([undefined, 'fr', 'en'])
    yield [
      `summary ${index}`,
      (module) => module.heroMovementSummary(state, language),
    ]
  }
}

function measure(window, list, layout) {
  const { Element } = window
  const arrows = () =>
    list().parentElement.querySelectorAll('button.hero-scroll')
  const frame = () => layout.available
  const visible = () => frame() - (arrows().length ? layout.arrows : 0)
  const isList = (element) => element === list()
  Object.defineProperties(Element.prototype, {
    clientWidth: {
      configurable: true,
      get() {
        return isList(this) ? visible() : frame()
      },
    },
    scrollWidth: {
      configurable: true,
      get() {
        return isList(this) ? Math.max(layout.content, visible()) : frame()
      },
    },
    scrollLeft: { configurable: true, get: () => layout.position },
  })
}

async function playArrows(module, seed) {
  const random = createRandom(seed)
  const observers = []
  class ResizeObserver {
    constructor(callback) {
      this.callback = callback
      observers.push(this)
    }
    observe(target) {
      this.target = target
    }
  }
  const page = openPage('<nav></nav>', { ResizeObserver })
  const { document, window } = page
  await settle()
  const nav = document.querySelector('nav')
  const heroes = ['Gem', 'Solmyr', 'Crag'].map((name, index) => ({
    id: index,
    name,
    movement: 100 * index,
  }))
  const layout = { available: 320, arrows: 80, content: 391, position: 0 }
  const render = () => {
    nav.innerHTML = random.next(8)
      ? module.heroMovementSummary(
          { turn: true, heroId: random.next(3), heroes },
          random.pick(['fr', 'en']),
        )
      : ''
  }
  const journal = []
  let paint
  measure(window, () => nav.querySelector('.hero-movement-list'), layout)
  const load = (name, rel) => {
    const element = document.createElement(name)
    if (rel) element.rel = rel
    document.head.append(element)
    element.dispatchEvent(new window.Event('load'))
  }
  try {
    render()
    paint = module.watchHeroMovement(nav)
    const steps = [
      paint,
      render,
      () =>
        (layout.content = random.pick([
          260, 320, 321, 322, 391, 391, 800, 800,
        ])),
      () => (layout.position = random.pick([0, 1, 2, 80, 149, 150, 151, 560])),
      () => nav.dispatchEvent(new window.Event('scroll')),
      () => observers.at(-1).callback(),
      () => load('link', 'stylesheet'),
      () => load('link', 'icon'),
      () => load('img'),
      () => random.pick([...nav.querySelectorAll('button'), null])?.focus(),
    ]
    for (let step = 0; step < 16; step++) {
      random.pick(steps)()
      const focused = document.activeElement
      journal.push(
        stableMarkup(nav),
        focused.dataset.heroIndex ?? focused.dataset.heroScroll,
      )
    }
    return [
      journal,
      page.failures,
      observers.length,
      observers[0].target === nav,
    ]
  } finally {
    document.activeElement.blur()
    layout.content = 0
    paint()
    await settle()
    await settle()
    page.close()
    await settle()
  }
}

export default function* heroMovementCases() {
  yield* texts()
  for (let seed = 1; seed <= 400; seed++)
    yield [`arrows ${seed}`, (module) => playArrows(module, seed)]
}
