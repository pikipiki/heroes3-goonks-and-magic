import {
  describe,
  onStage,
  releaseScreen,
  send,
  series,
  speak,
} from '../dom-inputs.mjs'
import { commandScenes } from '../hero-command-scenes.mjs'
import {
  createSlots,
  createState,
  slotFields,
} from '../hero-equipment-inputs.mjs'
import { equipmentScenes, playScenes } from '../hero-scenes.mjs'
import { createRandom, sample } from '../inputs.mjs'
import { createClock, settle } from '../virtual-clock.mjs'

const generatedId = /ui-menu-\d+|_r_[a-z0-9]+_/g
const drawn = (stage) => {
  const [markup, controls] = describe(stage)
  const stable = markup
    .replaceAll(generatedId, 'generated')
    .replaceAll('Mui-focusVisible ', '')
  return [stable, controls]
}
const page = {}
const markup = `<div class="mobile-play"></div>`
const source = { name: 'frame', width: 1600, height: 900 }
const atlasOf = (name) => ({ name, width: 480, height: 480 })

function pressSteps(random, panel) {
  const { next, pick } = random
  const all = (selector) => [...panel.querySelectorAll(selector)]
  const press = (selector) => {
    const button = pick([...all(selector), null])
    if (button && next(3)) button.focus()
    button?.click()
  }
  const type = (selector, change) => {
    const field = panel.querySelector(selector)
    if (!field) return
    field.focus()
    change(field)
  }
  return [
    ...['worn', 'backpack', 'skills', 'army', 'army', 'army'].map(
      (name) => () => press(`[data-hero-tab=${name}]`),
    ),
    ...['sets', 'war-machines', 'henchman'].map(
      (name) => () => press(`[data-hero-tab=${name}]`),
    ),
    ...Array(8).fill(() => press('[data-army-slot]')),
    () => press('.hero-army-slot-art'),
    () => press('.hero-army-slot-art'),
    ...Array(3).fill(() => press('.hero-army-slot:not(.hero-army-empty)')),
    ...Array(4).fill(() => press('#hero-army-split')),
    () => press('[data-hero-split-delta]'),
    () => press('[data-hero-split-delta]'),
    () =>
      type('#hero-army-split-num', (field) => {
        field.value = pick(['', '0', '1', '2', '2.5', '11', '39', '40'])
        send(field, 'input')
        send(field, 'change')
      }),
    ...[
      'army-details',
      'upgrade-all',
      'manage-troops',
      'troop-equipment',
      'espionage',
      'source-rebalance',
      'source-rebalance',
      'commander',
      'classic',
      'close',
      'move',
      'move',
      'confirm-move',
      'confirm-move',
      'confirm-move',
      'cancel',
      'combine',
      'combine',
    ].map((name) => () => press(`[data-hero-${name}]`)),
    ...Array(5).fill(() => press('[data-hero-slot]')),
    ...Array(4).fill(() => press('[data-hero-slot].can-receive')),
    () => press('[data-hero-slot="17"]'),
    () => press('[data-war-machine]'),
    () => press('[data-war-machine]'),
    () => press('[data-henchman-action]'),
    () => press('[data-henchman-action]'),
    () => press('h2,h3,p,header'),
  ]
}

function stateSteps(random, { equipment, view }) {
  const { next, pick } = random
  const show = (state) => {
    view.state = state
    equipment.update(state)
  }
  const refresh = (changes) => show({ ...view.state, ...changes })
  const changeHero = (changes) =>
    view.state.heroWindow &&
    refresh({ heroWindow: { ...view.state.heroWindow, ...changes } })
  const receive = () => {
    const pieces = view.state.heroWindow?.slots.map((entry) => ({
      ...entry,
      name: 'Sword',
    }))
    changeHero({ slots: pieces, picked: pick([null, { name: 'Ring' }]) })
  }
  const changeArmies = () =>
    refresh({
      armies: view.state.armies?.map((army) => ({
        ...army,
        slots: army.slots?.map((unit) =>
          unit && !next(3) ? { ...unit, count: unit.count + 1 } : unit,
        ),
      })),
    })
  return [
    () => changeHero({ picked: { name: 'Sword' } }),
    () => changeHero({ picked: { name: 'Sword' }, owned: true }),
    () => changeHero({ picked: null }),
    () => changeHero({ owned: pick([true, false]) }),
    () => changeHero({ id: pick([5, 6]) }),
    receive,
    receive,
    () => refresh({}),
    () => refresh({ turn: true }),
    () => refresh({ turn: !!next(2) }),
    changeArmies,
    changeArmies,
    () => refresh({ armies: [{ id: 5, slots: createSlots(random, 2) }] }),
    () => refresh({ mode: pick(['map', 'creature', 'town']) }),
    () => refresh({ mode: 'hero' }),
    () => refresh({ mode: 'hero' }),
    () => show(createState(random)),
    () => show(createState(random)),
  ]
}

function createSteps(random, parts) {
  const { clock, equipment, journal, panel, stage } = parts
  const { next, pick } = random
  return [
    ...pressSteps(random, panel),
    ...stateSteps(random, parts),
    () => equipment.showMobile(),
    () => equipment.showArmy(),
    () => equipment.showDeployment(next(7)),
    () => window.dispatchEvent(new Event('goonk-language')),
    () => {
      speak(random)
      window.dispatchEvent(new Event('goonk-language'))
    },
    () => speak(random),
    ...Array(3).fill(() => journal.push(equipment.paint(source))),
    () => {
      window.goonkHeroIconAtlas = pick([undefined, ...page.atlases])
      window.goonkArtifactAtlas = pick([undefined, ...page.atlases])
      window.goonkArtifactIds = pick([undefined, page.icons, page.icons])
      if (next(2)) window.dispatchEvent(new Event('goonk-artifacts'))
      journal.push(equipment.paint(source))
    },
    () => (page.hidden = !next(3)),
    () => {
      const grid = panel.querySelector('.hero-equipment-grid')
      if (grid) grid.scrollTop = next(90)
      const tabs = panel.querySelector('.hero-bag-tabs')
      if (tabs) tabs.scrollLeft = next(90)
    },
    () => {
      const event = new Event('dragstart', { cancelable: true })
      journal.push(panel.dispatchEvent(event))
    },
    () => stage.querySelector('button')?.focus(),
    () => clock.runUntil(clock.now + 3000),
  ]
}

function record(journal) {
  const { prototype } = HTMLCanvasElement
  const native = prototype.getContext
  prototype.getContext = function getContext() {
    const target = [this.className, ...Object.entries({ ...this.dataset })]
    return new Proxy(
      {},
      {
        get: (context, name) =>
          name === 'getImageData'
            ? () => ({ data: [] })
            : (first, ...rest) =>
                journal.push([target, name, first?.name ?? first, ...rest]),
        set: () => true,
      },
    )
  }
  const listeners = []
  const { addEventListener: listen, removeEventListener: forget } = globalThis
  globalThis.addEventListener = (...entry) => {
    listeners.push(entry)
    listen(...entry)
  }
  Object.defineProperty(document, 'hidden', {
    configurable: true,
    get: () => page.hidden,
  })
  return () => {
    delete document.hidden
    prototype.getContext = native
    globalThis.addEventListener = listen
    for (const entry of listeners) forget(...entry)
  }
}

async function play(module, seed, address, scene) {
  const random = createRandom(seed * 7919)
  const journal = []
  const clock = createClock()
  const restoreClock = clock.install({})
  page.atlases = [atlasOf('one'), atlasOf('two')]
  page.icons = new Map([
    [0, 11],
    [9, 3],
  ])
  page.hidden = false
  const release = record(journal)
  speak(random)
  try {
    return await onStage(markup, async (stage) => {
      const note =
        (name) =>
        (...values) =>
          journal.push([name, ...values.map((value) => value?.name ?? value)])
      const options = {
        root: stage,
        command: note('command'),
      }
      for (const name of ['onViewChange', 'notify', 'onManage', 'onUpgradeAll'])
        if (random.next(8)) options[name] = note(name)
      if (random.next(8))
        options.portrait = (unit) =>
          `<canvas data-creature-portrait="${unit.id}"></canvas>`
      const equipment = module.createHeroEquipment(options)
      const view = { state: scene?.state ?? createState(random) }
      if (random.next(2) || scene) equipment.showArmy()
      equipment.update(view.state)
      const panel = stage.querySelector('.hero-equipment-page') ?? stage
      const parts = { clock, equipment, journal, panel, stage, view }
      const steps = scene?.steps(parts) ?? createSteps(random, parts)
      const length = scene ? steps.length : 24
      for (let step = 0; step < length; step++) {
        try {
          await (scene ? steps[step] : random.pick(steps))()
        } catch (error) {
          journal.push(error.name)
        }
        await settle()
        await settle()
        const grid = panel.querySelector('.hero-equipment-grid')
        const tabs = panel.querySelector('.hero-bag-tabs')
        journal.push(grid?.scrollTop, tabs?.scrollLeft, drawn(stage))
      }
      equipment.update({ mode: 'map' })
      journal.push(drawn(stage))
      return journal
    })
  } finally {
    release()
    restoreClock()
    for (const name of ['HeroIconAtlas', 'ArtifactAtlas', 'ArtifactIds'])
      delete window[`goonk${name}`]
    await releaseScreen(address)
    await settle()
  }
}

function slotMarkup(module, seed) {
  const random = createRandom(seed * 7919)
  speak(random)
  const [unit] = createSlots(random)
  const slot = random.next(7)
  return [
    module.armySlotMarkup(slot, unit, sample(slotFields, random)),
    module.armySlotMarkup(slot, unit),
  ]
}

export default function* equipmentCases() {
  yield [
    'first focus',
    async (module, address) => {
      await play(module, 1, address)
    },
  ]
  yield* series(120, play)
  yield* playScenes('split', equipmentScenes, play)
  yield* playScenes('command', commandScenes, play)
  for (const [label, action] of series(600, slotMarkup))
    yield [`slot ${label}`, action]
}
