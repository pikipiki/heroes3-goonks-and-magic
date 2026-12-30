import { within } from 'storybook/test'
import { expect, it } from 'vitest'
import {
  adviceSelection,
  closeAdvice,
  exchangePlayer,
  openedAdvice,
} from './exchange-player-fixtures.mts'
import {
  emptyStack,
  heroExchangeState,
  mountExchange,
  pikemen,
} from './hero-exchange-fixtures.mts'

it('waits for the native receiving slot before preselecting a recommended donation', async () => {
  const state = heroExchangeState({ troopsOnly: true })

  state.heroExchange.heroes[0].army.slots.push({
    id: 8,
    name: 'Archer',
    count: 2,
  })

  const recipient = state.heroExchange.heroes[1]

  recipient.army.slots = [{ id: 9, name: 'Griffin', count: 5 }]

  const { command, exchange, panel } = mountExchange(state, 'en')
  const player = exchangePlayer(panel)

  await player.askAdvice()

  expect(openedAdvice().textContent).toContain(
    'Recommended: add to an empty slot',
  )
  expect(adviceSelection()).toBeNull()

  await closeAdvice()

  expect(command).not.toHaveBeenCalled()

  const ready = structuredClone(state)

  ready.heroExchange.heroes[1].army.slots.push(emptyStack())
  exchange.update(ready)
  await player.askAdvice()
  await player.user.click(adviceSelection())

  expect(openedAdvice()).toBeNull()
  expect(player.confirmation().disabled).toBe(false)
  expect(command).not.toHaveBeenCalled()

  await player.confirm()

  expect(command).toHaveBeenCalledExactlyOnceWith(94, 0, 0, 1, 6, pikemen(6).id)
})

it('retains the chosen transfer when the receiving hero name arrives', async () => {
  const state = heroExchangeState()

  delete state.heroExchange.heroes[1].name

  const { command, exchange, panel } = mountExchange(state, 'en')
  const player = exchangePlayer(panel)

  const recipient = () => within(panel).getAllByRole('heading', { level: 3 })[1]

  expect(recipient().textContent).toBe('')

  await player.pick('Lys <Rouge>', 'Hache')
  await player.press(/^, /u)

  expect(player.confirmation().disabled).toBe(false)

  const named = structuredClone(state)

  named.heroExchange.heroes[1].name = 'Orrin'
  exchange.update(named)

  expect(recipient().textContent).toBe('Orrin')
  expect(player.summary()).toContain('Orrin')
  expect(player.confirmation().disabled).toBe(false)
  expect(command).not.toHaveBeenCalled()

  await player.confirm()

  expect(command).toHaveBeenCalledExactlyOnceWith(92, 0, 3, 3, 30, -1)
})

it.each([
  { language: 'en', ranged: 'Ranged', rank: 'Rank' },
  { language: 'fr', ranged: 'À distance', rank: 'Rang' },
])(
  'keeps the ranged portrait and rank for an unnamed troop owner in $language',
  async ({ language, ranged, rank }) => {
    const { createCreaturePortraitArtworkNode } =
      await import('../../web/creature-portraits.mjs')
    const state = heroExchangeState({ troopsOnly: true })
    const recipient = state.heroExchange.heroes[1]

    delete recipient.name

    recipient.army.slots = [
      { id: 8, name: 'Archer', count: 2, shooter: true, experienceRank: 4 },
    ]

    const portrait = (unit) =>
      createCreaturePortraitArtworkNode(unit, '/test-portrait.png')

    const { panel } = mountExchange(state, language, portrait)
    const slot = within(panel).getByRole('button', { name: /^, Archer, 2$/u })

    expect(within(slot).getByRole('img', { name: 'Archer' })).not.toBeNull()
    expect(within(slot).getByTitle(ranged)).not.toBeNull()
    expect(within(slot).getByText(rank)).not.toBeNull()
  },
)
