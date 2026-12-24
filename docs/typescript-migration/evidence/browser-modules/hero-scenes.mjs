import { send } from './dom-inputs.mjs'
import { answers } from './hero-exchange-inputs.mjs'

const amounts = ['', '0', '1', '2', '2.5', '11', '12', '13']
const pikemen = { id: 1, name: 'Pikeman', count: 12 }
const archers = { id: 2, name: 'Archer', count: 3 }
const emptyStack = { id: -1, name: '', count: 0 }

const press = (panel, selector) => () => panel.querySelector(selector)?.click()
const enter = (panel, selector, value) => () => {
  const field = panel.querySelector(selector)
  if (!field) return
  field.focus()
  field.value = value
  send(field, 'input')
  send(field, 'change')
}

function equipmentScene(amount, target) {
  const slots = [pikemen, { ...pikemen }, null, archers, null, null, null]
  const heroWindow = { id: 5, name: 'Orrin', owned: true, slots: [] }
  const armies = [{ id: 5, name: 'Orrin', slots }]
  const state = { mode: 'hero', turn: true, heroWindow, armies }
  return {
    state,
    steps: ({ equipment, panel }) => [
      press(panel, '[data-army-slot="0"]'),
      press(panel, '#hero-army-split'),
      press(panel, '[data-hero-split-delta="1"]'),
      press(panel, '[data-hero-split-delta="-1"]'),
      press(panel, '[data-hero-split-delta="-1"]'),
      enter(panel, '#hero-army-split-num', amount),
      () => equipment.update({ ...state, day: 2 }),
      press(panel, `[data-army-slot="${target}"]`),
      press(panel, '#hero-army-split'),
      press(panel, '#hero-army-split'),
      press(panel, '[data-hero-army-details]'),
      press(panel, '[data-army-slot="3"]'),
      press(panel, '[data-army-slot="3"]'),
    ],
  }
}

function exchangeScene(amount, target, troopsOnly) {
  const hero = (heroId, slots) => ({
    id: heroId,
    name: `Hero ${heroId}`,
    owned: true,
    slots: [],
    army: { needsLastStack: true, slots },
  })
  const heroes = [
    hero(21, [pikemen, emptyStack, archers]),
    hero(24, [{ ...pikemen }, emptyStack, archers]),
  ]
  const state = {
    mode: 'hero-exchange',
    turn: true,
    heroExchange: { heroes, troopsOnly },
  }
  return {
    state,
    steps: ({ exchange, panel, view }) => [
      press(panel, '[data-exchange-tab=troops]'),
      press(panel, '[data-exchange-slot="0:0"]'),
      press(panel, '[data-exchange-actions]'),
      press(panel, '[data-exchange-split]'),
      press(panel, '[data-exchange-qty-delta="-1"]'),
      press(panel, `[data-exchange-slot="${target}"]`),
      press(panel, '[data-exchange-qty-delta="-1"]'),
      press(panel, '[data-exchange-qty-delta="1"]'),
      enter(panel, '[data-exchange-quantity]', amount),
      press(panel, '[data-exchange-confirm]'),
      () => {
        if (!view.order) return
        const [action, ...values] = view.order
        view.order = null
        const next = structuredClone(view.state)
        answers[action](next.heroExchange, values)
        view.state = next
        exchange.update(next)
      },
      press(panel, '[data-exchange-slot="1:2"]'),
      press(panel, '[data-exchange-reset]'),
    ],
  }
}

export const equipmentScenes = amounts.flatMap((amount) =>
  [1, 2, 3].map((target) => equipmentScene(amount, target)),
)
export const exchangeScenes = amounts.flatMap((amount) =>
  ['1:0', '1:1', '1:2', '0:1'].map((target, index) =>
    exchangeScene(amount, target, index % 2 === 1),
  ),
)

export const playScenes = (name, scenes, play) =>
  scenes.map((scene, index) => [
    `${name} ${index}`,
    (module, address) => play(module, index + 1, address, scene),
  ])
