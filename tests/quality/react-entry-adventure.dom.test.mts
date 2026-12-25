import { screen } from 'storybook/test'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import {
  disposeMaterialRoot,
  showBattleResult,
  showCampaignSetup,
  showOnlineLogin,
} from '../../src/main.tsx'
import { createStateStore } from '../../web/engine/state-store.mjs'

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
