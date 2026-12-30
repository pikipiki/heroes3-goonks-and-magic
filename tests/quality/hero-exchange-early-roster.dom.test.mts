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
import { required } from '../../src/browser/required-value.mts'

import type { ExchangeItem } from '../../src/browser/exchange-data.mts'

it('waits for the native receiving slot before preselecting a recommended donation', async (): Promise<void> => {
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

  const shownAdvice = openedAdvice()

  if (shownAdvice === null) {
    throw new Error('Missing fixture exchange advice')
  }

  expect(shownAdvice.textContent).toContain('Recommended: add to an empty slot')
  expect(adviceSelection()).toBeNull()

  await closeAdvice()

  expect(command).not.toHaveBeenCalled()

  const ready = structuredClone(state)

  ready.heroExchange.heroes[1].army.slots.push(emptyStack())
  exchange.update(ready)
  await player.askAdvice()
  await player.user.click(
    required(adviceSelection(), 'exchange advice selection'),
  )

  expect(openedAdvice()).toBeNull()

  const donationConfirm = player.confirmation()

  if (donationConfirm === null) {
    throw new Error('Missing fixture exchange confirmation')
  }

  expect(donationConfirm.disabled).toBe(false)
  expect(command).not.toHaveBeenCalled()

  await player.confirm()

  expect(command).toHaveBeenCalledExactlyOnceWith(94, 0, 0, 1, 6, pikemen(6).id)
})

it('retains the chosen transfer when the receiving hero name arrives', async (): Promise<void> => {
  const state = heroExchangeState()

  delete state.heroExchange.heroes[1].name

  const { command, exchange, panel } = mountExchange(state, 'en')
  const player = exchangePlayer(panel)

  if (panel === null) {
    throw new Error('Missing fixture exchange panel')
  }

  const recipient: () => HTMLElement = () =>
    required(
      within(panel).getAllByRole('heading', {
        level: 3,
      })[1],
      'receiving hero heading',
    )

  expect(recipient().textContent).toBe('')

  await player.pick('Lys <Rouge>', 'Hache')
  await player.press(/^, /u)

  const unnamedConfirm = player.confirmation()

  if (unnamedConfirm === null) {
    throw new Error('Missing fixture exchange confirmation')
  }

  expect(unnamedConfirm.disabled).toBe(false)

  const named = structuredClone(state)

  named.heroExchange.heroes[1].name = 'Orrin'
  exchange.update(named)

  expect(recipient().textContent).toBe('Orrin')
  expect(player.summary()).toContain('Orrin')

  const renamedConfirm = player.confirmation()

  if (renamedConfirm === null) {
    throw new Error('Missing fixture exchange confirmation')
  }

  expect(renamedConfirm.disabled).toBe(false)
  expect(command).not.toHaveBeenCalled()

  await player.confirm()

  expect(command).toHaveBeenCalledExactlyOnceWith(92, 0, 3, 3, 30, -1)
})

it.each([
  { language: 'en', ranged: 'Ranged', rank: 'Rank' },
  { language: 'fr', ranged: 'À distance', rank: 'Rang' },
] satisfies { language: 'en' | 'fr'; ranged: string; rank: string }[])(
  'keeps the ranged portrait and rank for an unnamed troop owner in $language',
  async ({ language, ranged, rank }): Promise<void> => {
    const { createCreaturePortraitArtworkNode } =
      await import('../../web/creature-portraits.mjs')
    const state = heroExchangeState({ troopsOnly: true })
    const recipient = state.heroExchange.heroes[1]

    delete recipient.name

    recipient.army.slots = [
      { id: 8, name: 'Archer', count: 2, shooter: true, experienceRank: 4 },
    ]

    const portrait: (unit: ExchangeItem) => Node | null = (unit) =>
      createCreaturePortraitArtworkNode(unit, '/test-portrait.png')

    const { panel } = mountExchange(state, language, portrait)
    const slot = within(required(panel, 'hero exchange panel')).getByRole(
      'button',
      { name: /^, Archer, 2$/u },
    )

    expect(within(slot).getByRole('img', { name: 'Archer' })).not.toBeNull()
    expect(within(slot).getByTitle(ranged)).not.toBeNull()
    expect(within(slot).getByText(rank)).not.toBeNull()
  },
)
