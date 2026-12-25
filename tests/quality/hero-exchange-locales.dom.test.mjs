import { expect, it } from 'vitest'
import {
  emptyStack,
  guardedGarrisonExchange,
  heroExchangeState,
  mountExchange,
  pikemen,
} from './hero-exchange-fixtures.mjs'
import { passTime } from './simulated-time-fixture.mjs'

it.each([
  {
    language: 'en',
    chooseItem: 'Choose an item to transfer.',
    chooseSlot: 'Choose a highlighted slot on the other hero.',
    swapMessage: 'Both items will swap heroes.',
    swapLabel: 'Confirm exchange',
    transferMessage: 'The item will join the other hero.',
    timeoutMessage: 'Transfer not confirmed. Retry.',
  },
  {
    language: 'fr',
    chooseItem: 'Choisis un objet à transférer.',
    chooseSlot: 'Choisis un emplacement en surbrillance chez l’autre héros.',
    swapMessage: 'Les deux objets vont changer de héros.',
    swapLabel: 'Confirmer l’échange',
    transferMessage: 'L’objet va rejoindre l’autre héros.',
    timeoutMessage: 'Transfert non confirmé. Réessaie.',
  },
])('swaps and transfers artifacts in $language', async (scenario) => {
  const state = heroExchangeState({
    heroes: [
      {
        id: 21,
        name: 'Lys',
        owned: true,
        army: { needsLastStack: true, slots: [pikemen(4), emptyStack()] },
        slots: [
          {
            slot: 999,
            id: 30,
            name: 'Relic',
            description: '{Ancient} power',
            icon: 11,
            backpack: false,
            destinations: [3, 19],
          },
          { slot: 19, id: -1, name: '', backpack: true, destinations: [] },
        ],
      },
      {
        id: 24,
        name: 'Orrin',
        owned: true,
        army: { needsLastStack: true, slots: [pikemen(2), emptyStack()] },
        slots: [
          {
            slot: 3,
            id: 41,
            name: 'Shield',
            icon: 12,
            backpack: false,
            destinations: [999],
          },
          { slot: 19, id: -1, name: '', backpack: true, destinations: [] },
        ],
      },
    ],
  })
  const menu = mountExchange(state, scenario.language)
  const { select, slot, click, command } = menu

  expect(select('.exchange-summary').textContent).toContain(scenario.chooseItem)

  slot(0, 999).click()

  expect(select('.exchange-description').textContent).toContain('Ancient power')
  expect(select('.exchange-summary').textContent).toContain(scenario.chooseSlot)

  slot(1, 3).click()

  expect(select('.exchange-summary').textContent).toContain(
    scenario.swapMessage,
  )
  expect(select('[data-exchange-confirm]').textContent).toBe(scenario.swapLabel)

  slot(1, 19).click()

  expect(select('.exchange-summary').textContent).toContain(
    scenario.transferMessage,
  )

  click('[data-exchange-confirm]')

  expect(command).toHaveBeenCalledWith(92, 0, 999, 19, 30, -1)

  await passTime(8000)

  expect(select('.exchange-summary').textContent).toContain(
    scenario.timeoutMessage,
  )
})

it.each([
  ['en', 'No compatible slot on the other hero.'],
  ['fr', 'Aucun emplacement compatible chez l’autre héros.'],
])(
  'keeps an artifact in place when no destination is compatible (%s)',
  (language, message) => {
    const state = heroExchangeState()

    state.heroExchange.heroes[0].slots[0].destinations = []

    const { select, slot, click, command } = mountExchange(state, language)

    slot(0, 3).click()

    expect(select('.exchange-summary').textContent).toContain(message)
    expect(select('[data-exchange-confirm]').disabled).toBe(true)
    expect(slot(1, 3)).toBeNull()

    click('[data-exchange-confirm]')

    expect(command).not.toHaveBeenCalled()
  },
)

it.each([
  ['en', 'No compatible slot.'],
  ['fr', 'Aucun emplacement compatible.'],
])(
  'keeps troops in place when the ally has no compatible slot (%s)',
  (language, notice) => {
    const state = heroExchangeState({ troopsOnly: true })
    const [donor, ally] = state.heroExchange.heroes

    donor.army = { needsLastStack: false, slots: [pikemen(4)] }
    ally.owned = false
    ally.army.slots = Array.from({ length: 7 }, () => ({
      ...pikemen(3),
      id: 2,
      name: 'Archers',
    }))

    const { command, select, slot } = mountExchange(state, language)

    slot(0, 0).click()

    expect(select('.exchange-summary').textContent).toContain(notice)
    expect(slot(1, 0).disabled).toBe(true)

    slot(1, 0).click()

    expect(select('[data-exchange-confirm]')).toBeNull()
    expect(command).not.toHaveBeenCalled()
  },
)

it.each([
  {
    language: 'en',
    guardTitle: 'Leave guards',
    guardNotice: 'Rearrange this garrison; its units cannot leave.',
    arrangeTitle: 'Arrange army',
    swapNotice: 'Both units will swap places.',
    lastStackNotice: 'Each hero must keep at least one creature.',
    donationNotice: 'Choose one of your units to give to your ally.',
  },
  {
    language: 'fr',
    guardTitle: 'Laisser des gardes',
    guardNotice:
      'Réorganise cette garnison ; ses troupes ne peuvent pas sortir.',
    arrangeTitle: 'Répartir les troupes',
    swapNotice: 'Les deux troupes vont être échangées.',
    lastStackNotice: 'Chaque héros doit garder au moins une créature.',
    donationNotice: 'Choisis une de tes troupes à donner à ton allié.',
  },
])(
  'renders garrison, troop arrangement and allied donation in $language',
  ({
    language,
    guardTitle,
    guardNotice,
    arrangeTitle,
    swapNotice,
    lastStackNotice,
    donationNotice,
  }) => {
    const garrisonState = guardedGarrisonExchange()
    const { exchange, select, slot, command } = mountExchange(
      garrisonState,
      language,
    )

    expect(select('h2').textContent).toBe(guardTitle)
    expect(select('.exchange-tabs')).toBeNull()

    slot(0, 0).click()

    expect(select('.exchange-summary').textContent).toContain(guardNotice)

    expect(select('[data-exchange-confirm]')).toBeNull()

    slot(1, 0).click()

    expect(select('[data-exchange-confirm]')).toBeNull()
    expect(command).not.toHaveBeenCalled()

    const arrangeState = structuredClone(garrisonState)

    arrangeState.heroExchange.garrison = false
    arrangeState.heroExchange.heroes[0].withdrawAllowed = true
    exchange.update(arrangeState)

    expect(select('h2').textContent).toBe(arrangeTitle)

    slot(1, 0).click()

    expect(select('.exchange-summary').textContent).toContain(swapNotice)
    expect(select('[data-exchange-confirm]').disabled).toBe(false)
    expect(command).not.toHaveBeenCalled()

    const allyState = heroExchangeState({
      heroes: [
        {
          id: 21,
          name: 'Lys',
          owned: true,
          army: { needsLastStack: true, slots: [pikemen(1)] },
          slots: [],
        },
        {
          id: 24,
          name: 'Ally',
          owned: false,
          army: {
            needsLastStack: true,
            slots: [{ id: 2, name: 'Archers', count: 3 }],
          },
          slots: [],
        },
      ],
    })

    exchange.update(allyState)

    expect(
      select('.exchange-tabs [data-exchange-tab="equipment"]'),
    ).not.toBeNull()
    expect(select('.exchange-tabs [data-exchange-tab="troops"]')).not.toBeNull()
    expect(select('.exchange-summary').textContent).toContain(donationNotice)

    slot(0, 0).click()

    expect(select('.exchange-summary').textContent).toContain(lastStackNotice)
    expect(select('[data-exchange-confirm]')).toBeNull()

    slot(0, 0).click()

    expect(select('.exchange-summary').textContent).toContain(donationNotice)
    expect(select('[data-exchange-confirm]')).toBeNull()
    expect(command).not.toHaveBeenCalled()

    exchange.update(arrangeState)

    expect(select('.exchange-tabs')).toBeNull()
  },
)

it('covers English and French full-army joining cards, self-swap block and incompatible equipment', () => {
  const fullArmy = Array.from({ length: 7 }, (unused, index) => ({
    id: index + 1,
    name: `Unit ${index + 1}`,
    count: 2,
  }))
  const joiningEmpty = heroExchangeState({
    troopsOnly: true,
    joining: true,
    heroes: [
      {
        id: 90,
        name: 'Waiting',
        owned: true,
        army: { needsLastStack: false, slots: [emptyStack()] },
        slots: [],
      },
      {
        id: 24,
        name: 'Orrin',
        owned: true,
        army: { needsLastStack: true, slots: fullArmy },
        slots: [],
      },
    ],
  })
  const english = mountExchange(joiningEmpty, 'en')

  expect(english.select('.exchange-joining-done-text strong').textContent).toBe(
    'Unit will join your army',
  )
  expect(english.select('.exchange-summary').textContent).toContain(
    'Unit ready! Close (✕) to continue.',
  )

  english.slot(1, 0).click()
  english.slot(1, 1).click()

  expect(english.select('.exchange-summary h3').textContent).toContain('Unit 2')

  const french = mountExchange(joiningEmpty, 'fr')

  expect(french.select('.exchange-joining-done-text strong').textContent).toBe(
    'La troupe va rejoindre votre armée',
  )
  expect(french.select('.exchange-inventories').textContent).toContain(
    '7/7 pleins',
  )

  const noDest = heroExchangeState({
    heroes: [
      {
        id: 21,
        name: 'Lys',
        owned: true,
        army: { needsLastStack: false, slots: [emptyStack()] },
        slots: [
          {
            slot: 3,
            id: 30,
            name: 'Hache',
            icon: 11,
            backpack: false,
            destinations: [],
          },
        ],
      },
      {
        id: 24,
        name: 'Orrin',
        owned: true,
        army: { needsLastStack: false, slots: [emptyStack()] },
        slots: [],
      },
    ],
  })

  french.exchange.update(noDest)
  french.click('[data-exchange-tab="equipment"]')
  french.slot(0, 3).click()

  expect(french.select('.exchange-summary').textContent).toContain(
    'Aucun emplacement compatible chez l’autre héros.',
  )
})
