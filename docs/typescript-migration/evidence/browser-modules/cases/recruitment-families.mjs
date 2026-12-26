import {
  describe,
  onStage,
  releaseScreen,
  send,
  series,
  speak,
} from '../dom-inputs.mjs'
import { createRandom } from '../inputs.mjs'
import {
  changeState,
  createScreen,
  createState,
  createUnit,
  installPage,
} from '../recruitment-inputs.mjs'
import { settleScreen } from '../screen-play.mjs'
import { withoutFocusRing } from '../steady-screen.mjs'

const statTitles = [
  ...['Attack', 'Defense', 'Damage', 'Health', 'Speed', 'Other'],
  ...['Attaque', 'Défense', 'Dégâts', 'Points de vie', 'Vitesse'],
]
  .map((title) => `<dt>${title}</dt>`)
  .join('')

function playerSteps({ next, pick }, stage, pass) {
  const anyOf = (selector) => {
    const found = [...stage.querySelectorAll(selector)]
    return found.length ? pick(found) : null
  }
  const press = (selector) => {
    const button = anyOf(selector)
    if (!button) return
    if (next(2)) button.focus()
    button.click()
  }
  const pressElsewhere = (selector) => {
    anyOf('input:not(:disabled),button:not(:disabled)')?.focus()
    anyOf(selector)?.click()
  }
  return [
    () => press('.hall-form'),
    () => press('.hall-form'),
    () => pressElsewhere('.hall-form'),
    () => pressElsewhere('.hall-form'),
    () => pressElsewhere('.hall-detail button'),
    async () => {
      const form = anyOf('.hall-form')
      if (!form) return
      form.click()
      await pass(pick([0, 100, 449, 450, 600]))
      form.click()
    },
    () => press('[data-hall-less]'),
    () => press('[data-hall-more]'),
    () => press('[data-hall-more]'),
    () => press('[data-hall-max]'),
    () => press('[data-hall-buy]'),
    () => press('[data-hall-buy]'),
    () => press('[data-hall-build]'),
    () => press('[data-presentation-close]'),
    () => {
      const input = stage.querySelector('input')
      if (!input || input.disabled) return
      if (next(3)) input.focus()
      input.value = pick(['0', '1', '3', '2.7', '-4', '99', ''])
      send(input, 'input')
    },
    () => {
      const list = stage.querySelector('.hall-families')
      if (!list) return
      list.scrollTop = pick([0, 60, 130])
      if (next(4)) send(list, 'scroll')
    },
  ]
}

function hallSteps(random, { stage, hall, panel, screen, engine, journal }) {
  const { next, pick } = random
  const { update } = engine
  const replace = (state) => {
    const canvas = stage.querySelector('canvas')
    update(state)
    journal.push(['old canvas', canvas?.width, canvas?.height])
  }
  const scrollThenReturn = () => {
    const list = stage.querySelector('.hall-families')
    if (!list) return
    list.scrollTop = pick([60, 130])
    if (next(4)) send(list, 'scroll')
    panel.innerHTML = ''
    update(structuredClone(engine.state))
  }
  return [
    () => update(structuredClone(engine.state)),
    () => update(changeState(random, engine.state)),
    () => update(changeState(random, engine.state)),
    () => replace(createState(random)),
    scrollThenReturn,
    () => {
      speak(random)
      update(structuredClone(engine.state))
    },
    () => {
      Object.assign(screen, createScreen(random))
      screen.resize()
    },
    () =>
      (stage.querySelector('#mobile-app').dataset.mode = pick(['fort', ''])),
    () => hall.focusUnit(pick([1, 2, 3, 11, 12, 21, 999])),
    () => hall.rememberScroll(),
    () => next(3) || hall.reset(),
    () => next(3) || (panel.innerHTML = ''),
    () => {
      if (next(3) || panel.querySelector('.hall-return-dock')) return
      panel.innerHTML =
        '<header class="creature-view-head"><h2>Fort &amp; co</h2><button data-recruit-all>All</button></header><div class="hall-return-dock"></div>'
    },
    () => journal.push(['canvases', hall.canvases.length]),
    () => journal.push(['previews', engine.state.previewUnits]),
  ]
}

function createEngine(random, journal) {
  const engine = {
    state: createState(random),
    update(state) {
      engine.state = state
      engine.hall.update(state)
    },
    command(...request) {
      journal.push(['command', ...request])
      if (random.next(5)) return
      const following = structuredClone(engine.state)
      const [action, , unitId] = request
      if (action === 61)
        for (const family of following.fortFamilies ?? [])
          for (const unit of family.variants)
            if (unit.id === unitId) unit.count -= 1
      engine.update(following)
    },
  }
  return engine
}

async function playHall(module, random, stage, journal) {
  const { next, pick } = random
  const screen = createScreen(random)
  const { clock, restore } = installPage(screen, journal)
  try {
    const panel = stage.querySelector('section')
    const engine = createEngine(random, journal)
    const hall = module.createRecruitmentHall({
      panel,
      command: engine.command,
      prices: (unit, amount, types) =>
        `<span>${(unit.cost ?? []).map((cost) => cost * amount)} ${types}</span>`,
      stats: ({ level }) =>
        `<dl><dt>Attack</dt><dd>${level}<span class="ui-stat-full">full</span></dd>${statTitles}</dl>`,
      ...(next(5)
        ? { openBuildings: (...request) => journal.push(['open', ...request]) }
        : { openBuildings: pick([null, undefined]) }),
    })
    engine.hall = hall
    const note = () => {
      const list = stage.querySelector('.hall-families')
      const canvas = stage.querySelector('canvas')
      journal.push(describe(stage), [list?.scrollTop, canvas?.width])
    }
    const pass = (duration) => clock.runUntil(clock.now + duration)
    const context = { stage, hall, panel, screen, engine, journal }
    const steps = [
      ...hallSteps(random, context),
      ...playerSteps(random, stage, pass),
      ...playerSteps(random, stage, pass),
    ]
    engine.update(engine.state)
    note()
    for (let step = 0; step < 24; step++) {
      await pick(steps)()
      note()
      await pass(pick([0, 0, 100, 319, 320, 6000]))
      await settleScreen()
      note()
    }
    await pass(1000)
    hall.reset()
  } finally {
    restore()
  }
}

async function play(module, seed, address) {
  const random = createRandom(seed)
  const journal = []
  speak(random)
  const markup =
    '<button>Outside</button><div id="mobile-app" data-mode="fort"><section></section></div>'
  const noteError = ({ error }) => journal.push(['page error', error.name])
  window.addEventListener('error', noteError)
  try {
    await onStage(markup, (stage) => playHall(module, random, stage, journal))
    return journal
  } finally {
    window.removeEventListener('error', noteError)
    await releaseScreen(address)
  }
}

function pureCheck(name) {
  return [
    `values of ${name}`,
    (module) => {
      const random = createRandom(name.length)
      return Array.from({ length: 300 }, () => {
        const state = createState(random)
        const unit = createUnit(random, 1, 0, 0)
        return name === 'recruitMaximum'
          ? module.recruitMaximum(random.pick([unit, null]), state.resources)
          : module.recruitmentFamilies(state)
      })
    },
  ]
}

export default function* recruitmentCases() {
  yield pureCheck('recruitMaximum')
  yield pureCheck('recruitmentFamilies')
  yield* series(200, (...values) => withoutFocusRing(() => play(...values)))
}
