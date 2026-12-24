import {
  createImages,
  createJourneys,
  createTown,
  developTown,
  finishBuilding,
} from '../construction-inputs.mjs'
import {
  describe,
  onStage,
  releaseScreen,
  send,
  series,
  speak,
} from '../dom-inputs.mjs'
import { createRandom } from '../inputs.mjs'
import { settleScreen } from '../screen-play.mjs'
import { createClock } from '../virtual-clock.mjs'

const pages = [
  '<div id="mobile-app" data-sheet="build"><section class="mobile-sheet"><button data-ui="close-sheet">x</button><div class="body"></div></section></div>',
  '<section class="mobile-sheet"><div class="body"></div></section>',
  '<div class="body"></div>',
]
const sizes = [
  [800, 500],
  [390, 844],
  [640, 639],
  [639, 500],
  [0, 0],
]
const regions = ['.body', '.building-list', '.building-detail', 'ol']
const presses = [
  '[data-building-id]',
  '[data-building-id]',
  '[data-building-id]',
  '[data-building-action]',
  '[data-building-action]',
  '[data-building-action]',
  '[data-building-prerequisite]',
  '[data-building-prerequisite]',
  '[data-building-project-step]',
  '[data-building-project-step]',
  '[data-building-improve]',
  '[data-building-grail]',
  '[data-building-tab]',
  '[data-building-back]',
  'button',
]

function createView(stage, { next, pick }) {
  const app = stage.querySelector('#mobile-app')
  const view = { size: pick(sizes), shown: next(3) > 0 }
  if (app)
    for (const [order, name] of ['clientWidth', 'clientHeight'].entries())
      Object.defineProperty(app, name, { get: () => view.size[order] })
  return Object.assign(view, { app, body: stage.querySelector('.body') })
}

function createWorld(seed, random, { clock, journal, view }) {
  const { next, pick } = random
  const entries = [{ path: 'mithril.png', url: 'blob:mithril' }]
  return {
    Image: createImages(seed, journal),
    goonkAssetURLs: pick([undefined, entries]),
    requestAnimationFrame: (action) => clock.plan(16, action),
    ResizeObserver:
      next(8) === 0
        ? undefined
        : class {
            constructor(action) {
              view.resized = action
            }
            observe() {}
            disconnect() {}
          },
  }
}

function createMenu(module, random, { note, view, town }) {
  const { next, pick } = random
  return module.createTownBuildingMenu({
    body: view.body,
    getState: () => town.state,
    asset: (path) => pick(['', undefined, `asset/${path}`]),
    canOpen: (route) => {
      note('can open', route)
      return next(10) > 0
    },
    openSheet: (...request) => note('open', ...request),
    closeSheet: () => note('close'),
    command: (action, building) => {
      note('command', action, building)
      if (action === 8 && next(3)) town.building = building
    },
    notify: (message) => note('notify', message),
  })
}

function createPresses(random, { stage, view }) {
  const { next, pick } = random
  const press = () => {
    const [...buttons] = stage.querySelectorAll(pick(presses))
    const button = pick(buttons)
    if (!button) return
    if (next(2)) button.focus()
    button.click()
  }
  return [
    ...Array(12).fill(press),
    () => {
      const [...fields] = stage.querySelectorAll(
        'select,[role=combobox],summary,h3,button',
      )
      pick(fields)?.focus()
    },
    () => {
      const field = stage.querySelector('select')
      if (!field) return
      field.selectedIndex = next(field.options.length)
      send(field, 'change')
      if (next(4) === 0) view.body.replaceChildren()
    },
    () => {
      const [...groups] = stage.querySelectorAll('details')
      const group = pick(groups)
      if (!group) return
      group.open = !group.open
      send(group, 'toggle')
    },
    () => {
      const region = stage.querySelector(pick(regions))
      if (region) region.scrollTop = 10 + next(90)
    },
  ]
}

function createStates(random, { menu, town, note }) {
  const { next, pick } = random
  const change = (state) => {
    town.state = state
    menu.update(state)
  }
  const route = () => {
    const { buildings = [] } = town.state
    const known = pick(buildings) ?? { id: 99 }
    return { id: next(8) ? known.id : 99, name: 'Piquier <1>', unitId: 3 }
  }
  const open = () => {
    town.state = { ...town.state, mode: 'town' }
    void menu.open()
    note('sent')
  }
  const openRoute = () => {
    town.state = { ...town.state, mode: 'fort' }
    return void menu.open(route())
  }
  const build = () => {
    if (town.building !== undefined)
      change(finishBuilding(town.state, town.building))
    town.building = undefined
  }
  return [
    ...[open, open, open, openRoute, openRoute, build, build, build, build],
    () => change(developTown(town.state, random)),
    () => change(structuredClone(town.state)),
    () => change({ ...town.state, turn: !town.state.turn }),
    () => {
      if (next(3) === 0) change(createTown(random))
    },
    () => {
      town.state = { ...town.state, mode: pick(['town', 'fort', 'map']) }
    },
    () => void menu.open(),
    () => menu.warm(town.state).map((entry) => entry.ready),
  ]
}

function createSteps(random, tools) {
  const { next, pick } = random
  const { menu, town, view, clock, note } = tools
  return [
    ...createPresses(random, tools),
    ...createStates(random, tools),
    ...createJourneys(random, tools),
    ...createJourneys(random, tools),
    () => note('back', menu.back()),
    () => {
      if (next(3) === 0) note('cancel', menu.cancel(pick([undefined, true])))
    },
    () => {
      const building = pick(town.state.buildings ?? [])
      if (building) note('art', menu.artURL(town.state, building))
    },
    () => speak(random),
    () => {
      view.size = pick(sizes)
      if (view.app) view.app.dataset.sheet = pick(['build', 'build', 'army'])
      const sheet = view.body.closest('.mobile-sheet')
      if (sheet) sheet.hidden = next(5) === 0
      view.resized?.()
    },
    () => clock.runUntil(clock.now + pick([16, 1600, 1600, 8000])),
  ]
}

async function useMenu(module, random, tools) {
  const { stage, note, clock } = tools
  const menu = createMenu(module, random, tools)
  const steps = createSteps(random, { ...tools, menu })
  const { pick } = random
  const look = () =>
    note(
      describe(stage),
      regions.map((name) => stage.querySelector(name)?.scrollTop),
    )
  void menu.open()
  note('sent')
  await clock.runUntil(random.pick([0, 1600]))
  for (let turn = 0; turn < 24; turn++) {
    try {
      await pick(steps)()
    } catch (error) {
      note('refused', error.name)
    }
    await settleScreen()
    look()
  }
  await clock.runUntil(clock.now + 9000)
  look()
  note('cancel', menu.cancel())
  look()
}

function play(module, seed, address) {
  const random = createRandom(seed)
  const clock = createClock()
  const journal = []
  const note = (...event) => journal.push([clock.now, ...event])
  const page = random.pick([pages[0], pages[0], pages[0], pages[0], ...pages])
  speak(random)
  return onStage(page, async (stage) => {
    const view = createView(stage, random)
    const town = { state: createTown(random), building: undefined }
    const tools = { stage, journal, clock, note, view, town }
    const restore = clock.install(createWorld(seed, random, tools))
    const { getClientRects } = Element.prototype
    Element.prototype.getClientRects = () => (view.shown ? [{}] : [])
    const noteError = ({ error }) => note('page error', error?.name)
    window.addEventListener('error', noteError)
    try {
      await useMenu(module, random, tools)
      return journal
    } finally {
      window.removeEventListener('error', noteError)
      Element.prototype.getClientRects = getClientRects
      restore()
      await releaseScreen(address)
    }
  })
}

const goals = [
  undefined,
  { id: 1, state: 8, missingPrerequisites: [2, 3, 4, 5] },
  { id: 1, state: 9, missingPrerequisites: [3] },
  { id: 1, state: 5, missingPrerequisites: [3] },
  { id: 1, state: 8 },
  { id: 1, state: 8, built: true, missingPrerequisites: [2] },
]

function* prerequisiteCases() {
  for (let seed = 1; seed <= 300; seed++) {
    const random = createRandom(seed)
    const buildings = Array.from({ length: 6 }, (_item, order) => ({
      id: order,
      key: random.pick(['core:grail', 'core:fort', undefined]),
      state: random.pick([5, 6, 8]),
      built: random.next(4) === 0,
      allowed: random.next(3) === 0,
      missingPrerequisites: random.pick([undefined, [1], [1, 2, 3]]),
    }))
    const goal = random.pick(goals)
    const state = { buildings: random.pick([buildings, buildings, undefined]) }
    yield [
      `prerequisite ${seed}`,
      ({ nextBuildingPrerequisite }) => nextBuildingPrerequisite(state, goal),
    ]
  }
}

export default function* townBuildingMenuCases() {
  yield* prerequisiteCases()
  yield* series(200, play)
}
