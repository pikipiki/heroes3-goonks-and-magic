import { screen } from 'storybook/test'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import {
  disposeMaterialRoot,
  showBattleResult,
  showCampaignSetup,
  showMithril,
  showOnlineLogin,
  showProgression,
  showSpellbook,
} from '../../src/main.tsx'
import { createStateStore } from '../../web/engine/state-store.mjs'
import { createProgressionSession } from '../../web/progression-session.mjs'
import { createSpellbookSession } from '../../web/spellbook-session.mjs'
import { towerOf } from './progression-fixtures.mts'

const menu = document.createElement('main')

beforeEach(() => {
  document.body.replaceChildren(menu)
})

afterEach(() => {
  disposeMaterialRoot(menu, false)
})

it('shows the preparation of a campaign', () => {
  showCampaignSetup(menu, {
    state: createStateStore({
      stage: 'loading',
      screen: {},
      starting: false,
      requested: null,
    }),
    actions: {
      leave: vi.fn(),
      skipIntroduction: vi.fn(),
      chooseChapter: vi.fn(),
      chooseBonus: vi.fn(),
      chooseDifficulty: vi.fn(),
      start: vi.fn(),
    },
  })

  expect(screen.getByRole('status')).toBeTruthy()
})

it('shows the result of a battle', () => {
  showBattleResult(menu, {
    state: createStateStore({
      report: { won: true, description: 'A glorious victory!', sides: [] },
      confirming: false,
    }),
    titleId: 'battle-result-title',
    confirm: vi.fn(),
  })

  expect(screen.getByText('A glorious victory!')).toBeTruthy()
})

it('shows the sign in of the online game', () => {
  showOnlineLogin(menu, {
    state: createStateStore({
      login: { onlineHasAccount: true },
      playerName: '',
      submitting: false,
    }),
    rename: vi.fn(),
    connect: vi.fn(),
    leave: vi.fn(),
  })

  expect(screen.getByRole('status')).toBeTruthy()
})

it('shows the sites that mithril improves', () => {
  showMithril(menu, {
    state: createStateStore({
      panel: { mithril: { revision: 1, amount: 12 } },
      pending: false,
      pricesOpen: false,
      selectedTerrains: {},
    }),
    actions: {
      togglePrices: vi.fn(),
      selectTerrain: vi.fn(),
      purchase: vi.fn(),
      close: vi.fn(),
    },
  })

  expect(screen.getByText('12 Mithril')).toBeTruthy()
})

it('shows the spellbook', () => {
  const { state, actions } = createSpellbookSession(vi.fn())

  showSpellbook(menu, {
    state,
    actions,
    pictures: { icon: vi.fn(() => ''), findNative: vi.fn(() => null) },
  })

  expect(screen.getByRole('heading', { name: /^Spellbook/u })).toBeTruthy()
})

it('shows the progression choices', () => {
  const { state, actions } = createProgressionSession(vi.fn(), towerOf(), '5:9')

  showProgression(menu, {
    state,
    actions,
    describe: vi.fn(() => ({ name: '', effects: null })),
    paintIcon: vi.fn(),
  })

  expect(screen.getByRole('heading', { name: 'Emerald <Tower>' })).toBeTruthy()
})
