import { answers } from './hero-exchange-inputs.mjs'

const source = { name: 'frame', width: 1600, height: 900 }
const press =
  (panel, selector, position = 0) =>
  () =>
    [...panel.querySelectorAll(selector)].at(position)?.click()

const artifact = (slot, changes) => ({
  slot,
  name: 'Sword',
  icon: 9,
  allowed: true,
  movable: true,
  ...changes,
})
const machine = (level, active) => ({
  name: `Machine ${level}`,
  level,
  count: 1,
  artifact: level,
  active,
  discard: level,
})

function createHero(owned) {
  return {
    id: 5,
    name: 'Orrin',
    owned,
    commanderIcon: 5,
    canRebalanceSourceArtifacts: true,
    primarySkills: [1, 2, 3, 4],
    skills: [{ name: 'Espionage', icon: 1, espionage: true }],
    slots: [
      artifact(3, { canAssemble: true }),
      artifact(6, { canDisassemble: true }),
      artifact(17, { name: 'Spellbook', icon: 0 }),
    ],
    backpack: [artifact(19)],
    warMachines: [machine(4, true), machine(5, false)],
    henchman: {
      revision: 1,
      alive: true,
      canEquipHeldBanner: true,
      canEquipBanner: true,
      canReturnBanner: true,
      canResurrect: true,
      unit: { id: 1, name: 'Pikeman' },
      candidates: [{ id: 1, slot: 0, name: 'Pikeman', available: true }],
    },
  }
}

const tab = (panel, name) => press(panel, `[data-hero-tab=${name}]`)

const sheetSteps = ({ panel }) => [
  tab(panel, 'skills'),
  press(panel, '[data-hero-espionage]'),
  press(panel, '[data-hero-commander]'),
  tab(panel, 'war-machines'),
  press(panel, '[data-war-machine]'),
  press(panel, '[data-war-machine]', 1),
  tab(panel, 'henchman'),
  press(panel, '[data-henchman-action]'),
  press(panel, '[data-henchman-action]', -1),
]

const wearSteps = ({ equipment, panel, view }) => {
  const pick = (picked) => () => {
    const heroWindow = { ...view.state.heroWindow, picked }
    view.state = { ...view.state, heroWindow }
    equipment.update(view.state)
  }
  return [
    tab(panel, 'worn'),
    press(panel, '[data-hero-slot="17"]'),
    press(panel, '[data-hero-slot="3"]'),
    press(panel, '[data-hero-combine]'),
    press(panel, '[data-hero-slot="6"]'),
    press(panel, '[data-hero-combine]'),
    press(panel, '[data-hero-source-rebalance]'),
    press(panel, '[data-hero-move]'),
    pick({ name: 'Sword' }),
    press(panel, '[data-hero-slot="3"]'),
    press(panel, '[data-hero-confirm-move]'),
    press(panel, '[data-hero-slot="6"]'),
    pick(null),
    pick({ name: 'Ring' }),
    press(panel, '[data-hero-cancel]'),
    press(panel, '[data-hero-close]'),
  ]
}

const paintSteps = ({ equipment }) => [
  () => {
    window.goonkArtifactAtlas = { name: 'one', width: 768, height: 96 }
    window.goonkArtifactIds = new Map([
      [0, 11],
      [9, 3],
    ])
    window.dispatchEvent(new Event('goonk-artifacts'))
  },
  () => equipment.showMobile(),
  () => equipment.paint(source),
  () => window.dispatchEvent(new Event('goonk-artifacts')),
  () => equipment.paint(source),
  () => equipment.paint(source),
  () => window.dispatchEvent(new Event('goonk-language')),
]

const leaveSteps = ({ equipment, view }) => [
  () => equipment.update({ mode: 'map' }),
  () => equipment.showDeployment(2),
  () => equipment.update(view.state),
]

function commandScene(owned, turn) {
  const slots = [{ id: 1, name: 'Pikeman', count: 12 }]
  const armies = [{ id: 5, name: 'Orrin', slots }]
  return {
    state: { mode: 'hero', turn, armies, heroWindow: createHero(owned) },
    steps: (parts) =>
      [paintSteps, sheetSteps, wearSteps, leaveSteps].flatMap((steps) =>
        steps(parts),
      ),
  }
}

function exchangeState(options) {
  const unit = { id: 1, name: 'Pikeman', count: 12 }
  const empty = { id: -1, name: '', count: 0 }
  const hero = (heroId) => ({
    id: heroId,
    name: `Hero ${heroId}`,
    owned: true,
    slots: [],
    army: { needsLastStack: true, slots: [unit, { ...unit, id: 2 }, empty] },
  })
  const heroExchange = { heroes: [hero(21), hero(24)], ...options }
  return { mode: 'hero-exchange', turn: true, heroExchange }
}

function dismissalScene({ answer, late, received }) {
  const state = exchangeState({ troopsOnly: false })
  const change = (action) => (parts) => () => {
    const next = structuredClone(parts.view.state)
    action(next, parts)
    parts.view.state = next
    parts.exchange.update(next)
  }
  const recruit = change(({ heroExchange: { heroes } }) => {
    heroes[0].army.slots[0].count = 13
  })
  const receive = change((next, { view }) => {
    if (view.order?.[0] === 113)
      answers[113](next.heroExchange, view.order.slice(1))
  })
  return {
    state,
    steps: (parts) => [
      press(parts.panel, '[data-exchange-tab=troops]'),
      press(parts.panel, '[data-exchange-slot="0:0"]'),
      press(parts.panel, '[data-exchange-actions]'),
      press(parts.stage, '[data-exchange-dismiss]'),
      ...(late ? [recruit(parts)] : []),
      press(parts.stage, '.MuiDialogActions-root button', answer),
      () => parts.clock.runUntil(parts.clock.now + 400),
      ...(received ? [receive(parts)] : []),
      () => parts.clock.runUntil(parts.clock.now + 8001),
    ],
  }
}

export const commandScenes = [true, false].flatMap((owned) =>
  [true, true, false].map((turn) => commandScene(owned, turn)),
)
export const dismissalScenes = [
  { answer: 0 },
  { answer: 1, received: true },
  { answer: 1, received: false },
  { answer: 1, late: true },
].flatMap((options) => [dismissalScene(options), dismissalScene(options)])

function skipScene({ answer, changed }) {
  const state = exchangeState({ troopsOnly: true, joining: true })
  return {
    state,
    steps: ({ clock, exchange, panel, stage }) => [
      press(panel, '[data-exchange-skip]'),
      ...(changed ? [() => exchange.update({ ...state, turn: false })] : []),
      press(stage, '.MuiDialogActions-root button', answer),
      () => clock.runUntil(clock.now + 400),
      press(panel, '[data-exchange-close]'),
      press(panel, '[data-exchange-cancel-finish]'),
      press(panel, '[data-exchange-close]'),
      press(panel, '[data-exchange-commit-finish]'),
      () => clock.runUntil(clock.now + 4001),
    ],
  }
}

export const skipScenes = [
  { answer: 0 },
  { answer: 1 },
  { answer: 1, changed: true },
].flatMap((options) => [skipScene(options), skipScene(options)])
