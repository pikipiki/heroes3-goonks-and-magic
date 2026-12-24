import '../style-iterator.mjs'
import {
  describe,
  onStage,
  releaseScreen,
  send,
  series,
  speak,
} from '../dom-inputs.mjs'
import { createRandom, sample } from '../inputs.mjs'
import { settle } from '../virtual-clock.mjs'

const texts = [undefined, null, '', 'Mine', '<b>"&\'</b>']
const offerFields = {
  name: texts,
  x: [0, 4, undefined],
  y: [1, 9],
  kind: [undefined, 0, 1, 2, 3, 4, 5, 6, 6, 7, 8, 8, 8, 8, 8, 12],
  choice: [undefined, null, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  cost: [0, 1, 4, undefined],
  available: [true, true, true, false],
  active: [false, false, false, true],
  days: [undefined, 0, 1, 7],
  protection: [true, false, undefined],
  description: texts,
  current: texts,
  upgrade: texts,
  upgrades: [undefined, null, [], ['One'], ['A<', 'B'], 'text'],
  dailyIncome: [undefined, undefined, 0, 500],
  resource: texts,
  incomePercent: [undefined, 100, 80, 0],
}
const information = {
  total: texts,
  title: ['Prices', '<i>', undefined],
  help: texts,
  prices: [undefined, [], ['Mine: 1', '<Town>'], ['One']],
}

function createData(random) {
  const { next, pick } = random
  const offers = Array.from({ length: next(6) }, () => ({
    id: next(4),
    ...sample(offerFields, random),
  }))
  return {
    amount: pick([undefined, null, 0, 12]),
    revision: pick([undefined, 0, 1, 2, 3]),
    information: next(2)
      ? sample(information, random)
      : pick([undefined, null]),
    offers: pick([undefined, [], offers, offers, offers, offers]),
  }
}

function markup(module, seed) {
  const random = createRandom(seed * 7919)
  speak(random)
  const { pick } = random
  const options = sample(
    {
      pending: [true, false],
      canAct: [true, true, false, undefined],
      selectedTerrains: [undefined, {}, { 0: 1, 1: 2, 2: 0 }],
    },
    random,
  )
  const data = createData(random)
  return pick([0, 1, 1])
    ? module.renderMithrilOffers(data, options)
    : module.renderMithrilOffers(data)
}

const frame =
  '<div class="scene-tools"></div><nav class="mobile-nav"></nav><p>Map</p>'

function createSteps(random, page) {
  const { next, pick } = random
  const { mithril, stage } = page
  const refresh = (changes) => {
    page.state = { ...page.state, ...changes }
    mithril.update(page.state)
  }
  const press = (selector) => {
    const controls = [...stage.querySelectorAll(selector)]
    if (controls.length) pick(controls).click()
  }
  return [
    () => refresh({}),
    () => refresh({ mithril: createData(random) }),
    () =>
      refresh({
        mithril: { ...page.state.mithril, revision: pick([0, 1, 2, 5, 9]) },
      }),
    () => refresh({ turn: !!next(4) }),
    () =>
      refresh({
        mithrilEnabled: !!next(5),
        mithrilDisplayEnabled: pick([undefined, true]),
      }),
    () => refresh({ mode: pick(['map', 'map', 'town']) }),
    () => refresh({ mode: 'map', mithrilEnabled: true, turn: true }),
    () => refresh({ mithril: pick([undefined, null, page.state.mithril]) }),
    () => press('[data-mithril-open]'),
    () => press('[data-mithril-open]'),
    () => press('[data-mithril-prices]'),
    () => press('[data-mithril-prices]'),
    () => press('[data-mithril-buy]'),
    () => press('[data-mithril-buy]'),
    () => press('[data-mithril-buy]'),
    () => !next(3) && press('[data-mithril-close]'),
    () => press('h2,h3,p'),
    () => speak(random),
    () => {
      const content = stage.querySelector('.mithril-content')
      if (content) content.scrollTop = next(40)
    },
    () => {
      const fields = [...stage.querySelectorAll('select')]
      if (!fields.length) return
      const field = pick(fields)
      field.selectedIndex = next(field.options.length)
      if (!next(6)) field.disabled = true
      send(field, 'change')
    },
    () => send(stage.querySelector('.mithril-panel') ?? stage, 'change'),
  ]
}

async function play(module, seed, address) {
  const random = createRandom(seed * 7919)
  speak(random)
  try {
    return onStage(frame, (stage) => {
      const journal = []
      const mithril = module.createMithrilEnhancements({
        root: stage,
        command: (...order) => journal.push(order),
      })
      const page = {
        stage,
        mithril,
        state: {
          mode: 'map',
          turn: true,
          mithrilEnabled: true,
          mithril: createData(random),
        },
      }
      mithril.update(page.state)
      if (random.next(5)) stage.querySelector('[data-mithril-open]').click()
      const steps = createSteps(random, page)
      for (let step = 0; step < 25; step++) {
        random.pick(steps)()
        const content = stage.querySelector('.mithril-content')
        journal.push(mithril.active, content?.scrollTop, describe(stage))
      }
      return journal
    })
  } finally {
    await releaseScreen(address)
    await settle()
  }
}

export default function* mithrilCases() {
  yield [
    'stylesheet',
    () =>
      [...document.head.querySelectorAll('link')]
        .map((link) => [link.rel, link.href.replace(/^.*\/web\//u, '')])
        .filter(([, address]) => address.includes('mithril')),
  ]
  for (const [label, action] of series(300, play)) yield [label, action]
  for (const [label, action] of series(2000, markup))
    yield [`markup ${label}`, action]
}
