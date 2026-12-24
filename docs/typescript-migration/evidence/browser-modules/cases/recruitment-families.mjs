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
import { createClock, settle } from '../virtual-clock.mjs'

const names = [undefined, null, '', 'Archer', 'Marksman', '<b>"&\'</b>']
const unitFields = {
  name: names,
  rank: [0, 1, 2, 3, 4, 5, 6, undefined],
  built: [true, true, true, false],
  count: [0, 1, 3, 3, 12, 12, 12, undefined],
  cost: [undefined, [], [0, 0, 100], [2, 0, 50], [0, 0, 5000]],
  requiredBuildingId: [undefined, 30, 31],
}
const statistics = `<dl>${[
  'Attack',
  'Defense',
  'Damage',
  'Health',
  'Speed',
  'Attaque',
  'Défense',
  'Dégâts',
  'Points de vie',
  'Vitesse',
  'Shots',
]
  .map(
    (name, value) =>
      `<dt>${name}</dt><dd>${value}<span class="ui-stat-full"> of 9</span></dd>`,
  )
  .join('')}</dl>`

function createState(random) {
  const { next, pick } = random
  const families = []
  const unit = (level, unitId) => ({
    id: unitId,
    level,
    ...sample(unitFields, random),
  })
  for (let level = 0; level < next(4); level++) {
    const variants = Array.from({ length: 1 + next(3) }, (unused, rank) =>
      unit(level, level * 10 + rank),
    )
    families.push({
      level,
      label: pick([undefined, '', '{Tier} <1>']),
      count: pick([0, 1, 5]),
      variants,
    })
  }
  const all = families.flatMap(({ variants }) => variants)
  const stock = pick([
    { fortFamilies: families },
    { fortFamilies: families },
    { fortFamilies: families },
    {
      fortFamilies: pick([undefined, []]),
      fortRows: pick([undefined, ...families.map(() => all), all]),
      recruits: pick([undefined, all.filter(() => next(2))]),
    },
  ])
  return {
    ...stock,
    turn: !!next(6),
    resources: pick([undefined, [9, 9, 900], [9, 9, 900], [1, 1, 100]]),
    resourceTypes: ['wood', 'mercury', 'gold'],
    armies: pick([
      undefined,
      [],
      [{}],
      [{ slots: [null, { id: 1 }] }],
      [{ slots: [{ id: 0 }] }],
    ]),
    buildings: pick([
      undefined,
      [{ id: 30, name: 'Tower' }],
      [{ id: 30 }, { id: 31 }],
    ]),
    previewUnits: pick([undefined, [{ id: 1 }, { id: 2 }, { id: 10 }]]),
  }
}

const header =
  '<header class="creature-view-head"><h2>Fort <1></h2><button data-recruit-all>Recruit all</button></header>'

function createSteps(random, { app, clock, hall, journal, page, panel }) {
  const { next, pick } = random
  const all = (selector) => [...panel.querySelectorAll(selector)]
  const press = (selector) => pick([...all(selector), null])?.click()
  const refresh = (changes) => {
    page.state = { ...page.state, ...changes }
    hall.update(page.state)
    journal.push(page.state.previewUnits)
  }
  const pass = (duration) => clock.runUntil(clock.now + duration)
  const doubleTap = async (pause) => {
    const form = pick([...all('.hall-form'), null])
    form?.click()
    await pass(pause)
    form?.click()
  }
  const buy = () => press('[data-hall-buy]')
  const type = (focused) => {
    const [input] = all('input')
    if (!input) return
    if (focused) input.focus()
    input.value = pick(['', '0', '1', '2', '2.7', '99'])
    send(input, 'input')
  }
  const size = (width, height) => () => (page.size = { width, height })
  return [
    () => press('.hall-form'),
    () => press('.hall-form'),
    () => all('.hall-form').at(-1)?.focus(),
    ...[0, 100, 319, 320, 449, 450].map((pause) => () => doubleTap(pause)),
    buy,
    buy,
    buy,
    () => press('[data-hall-build]'),
    () => press('[data-hall-build]'),
    () => press('[data-hall-less]'),
    () => press('[data-hall-more]'),
    () => press('[data-hall-more]'),
    () => press('[data-hall-max]'),
    () => type(true),
    () => type(false),
    () => press('[data-presentation-close]'),
    () => refresh({}),
    () => refresh({}),
    () => refresh({ turn: !!next(3) }),
    () => refresh({ armies: [{ slots: [null] }] }),
    () => refresh(createState(random)),
    () => refresh(createState(random)),
    () => hall.focusUnit(pick([0, 1, 2, 10, 11, 99])),
    () => hall.rememberScroll(),
    () => {
      hall.reset()
      if (next(2)) panel.replaceChildren()
    },
    () => {
      panel.innerHTML = `${header}<nav class="hall-return-dock"></nav>`
      refresh({})
    },
    () => {
      const [list] = all('.hall-families')
      if (!list) return
      list.scrollTop = next(300)
      if (next(2)) send(list, 'scroll')
    },
    () => (app.dataset.mode = pick(['fort', 'fort', 'map'])),
    size(390, 844),
    size(844, 390),
    () => (page.space = pick([0, 3, 200, 400, 700])),
    () => page.resize?.(),
    () => page.resize?.(),
    () =>
      (window.goonkCreaturePreviewRects = pick([undefined, new Map([[2]])])),
    () => speak(random),
    ...[10, 319, 320, 1000, 4900, 5000, 5001].map((pause) => () => pass(pause)),
  ]
}

function measureHall(page) {
  const { prototype } = HTMLElement
  const nativeRect = prototype.getBoundingClientRect
  const nativeStyle = globalThis.getComputedStyle
  prototype.getBoundingClientRect = function measured() {
    if (this.id === 'mobile-app') return page.size
    if (!this.matches('.hall-family')) return nativeRect.call(this)
    const row = this.parentElement.style.getPropertyValue('--hall-row-height')
    return { height: parseFloat(row) || page.row }
  }
  Object.defineProperty(prototype, 'clientHeight', {
    configurable: true,
    get() {
      return this.matches('.hall-families') ? page.space : 0
    },
  })
  globalThis.getComputedStyle = (element, ...rest) =>
    element.matches('.hall-families')
      ? { rowGap: page.gap, paddingTop: '3px', paddingBottom: '5px' }
      : nativeStyle(element, ...rest)
  return () => {
    prototype.getBoundingClientRect = nativeRect
    delete prototype.clientHeight
    globalThis.getComputedStyle = nativeStyle
  }
}

async function play(module, seed, address) {
  const random = createRandom(seed * 7919)
  const { pick } = random
  const clock = createClock()
  const journal = []
  const page = {
    size: { width: 390, height: 844 },
    space: pick([0, 300, 600]),
    row: pick([0, 50]),
    gap: pick(['4px', '4px', 'normal']),
  }
  const restore = clock.install({
    ResizeObserver: class {
      constructor(action) {
        if (!page.resize) page.resize = () => action([])
      }
      observe(element) {
        if (element.matches('.hall-families')) journal.push('observed')
      }
      unobserve() {}
      disconnect() {
        journal.push('disconnected')
      }
    },
  })
  const restoreMeasures = measureHall(page)
  const observer = page.resize
  speak(random)
  try {
    return await onStage(
      `<section id="mobile-app" data-mode="fort"><div class="panel">${pick(['', header])}</div></section>`,
      async (stage) => {
        const [app] = stage.children
        const [panel] = app.children
        const options = {
          panel,
          command: (...order) => journal.push([clock.now, ...order]),
          prices: (unit, quantity, types) =>
            `<b>${unit.cost ?? 'free'} ${quantity} ${types}</b>`,
          stats: () => statistics,
        }
        if (random.next(5))
          options.openBuildings = (...order) => journal.push(['open', ...order])
        const hall = module.createRecruitmentHall(options)
        page.state = createState(random)
        const parts = { app, clock, hall, journal, page, panel }
        const steps = createSteps(random, parts)
        journal.push(observer)
        for (let step = 0; step < 24; step++) {
          try {
            if (step) await pick(steps)()
            else hall.update(page.state)
          } catch (error) {
            journal.push(error.name)
          }
          await settle()
          const list = panel.querySelector('.hall-families')
          const { canvases } = hall
          journal.push(
            list?.scrollTop,
            canvases.map((canvas) => canvas.outerHTML),
            describe(stage),
          )
        }
        await clock.runUntil(clock.now + 10_000)
        return journal
      },
    )
  } finally {
    restoreMeasures()
    restore()
    delete window.goonkCreaturePreviewRects
    await releaseScreen(address)
  }
}

function families(module, seed) {
  const random = createRandom(seed * 7919)
  const state = createState(random)
  const found = module.recruitmentFamilies(state)
  const [first] = found
  return [
    found === state.fortFamilies,
    found,
    module.recruitMaximum(first?.variants[0], state.resources),
    module.recruitMaximum(first?.variants[0]),
    module.recruitMaximum(random.pick([null, undefined])),
  ]
}

export default function* hallCases() {
  yield [
    'first focus',
    async (module, address) => {
      await play(module, 1, address)
    },
  ]
  yield* series(500, play)
  for (const [label, action] of series(1500, families))
    yield [`stock ${label}`, action]
}
