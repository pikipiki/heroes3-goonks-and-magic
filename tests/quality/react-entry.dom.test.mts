import { screen } from 'storybook/test'
import { afterEach, expect, it, vi } from 'vitest'
import {
  disposeMaterialRoot,
  renderMarkup,
  showCampaignCatalogue,
  showHome,
  showLaunchStatus,
  showSavedGames,
} from '../../src/main.tsx'
import { orderCodes } from '../../web/engine/order-codes.mjs'
import { createStateStore } from '../../web/engine/state-store.mjs'

const menu = document.createElement('main')

const homeServices = {
  state: createStateStore({
    connecting: false,
    launch: { action: orderCodes.openNewGame, at: 0, failed: false },
    online: { device: false, hosted: false },
  }),
  send: vi.fn(),
  actions: { openHostedMatch: vi.fn(), restart: vi.fn() },
}

afterEach(() => {
  disposeMaterialRoot(menu, false)
})

it('replaces the previous screen with the campaigns', () => {
  const state = createStateStore({ campaigns: [{ index: 4, name: 'Gelu' }] })

  document.body.replaceChildren(menu)
  renderMarkup(menu, '<button>Load game</button>')

  showCampaignCatalogue(menu, { state, send: vi.fn() })

  expect(screen.queryByRole('button', { name: 'Load game' })).toBeNull()
  expect(screen.getByRole('button', { name: 'Gelu' })).toBeTruthy()
})

it('shows the home menu and the launch status', () => {
  document.body.replaceChildren(menu)

  showHome(menu, homeServices)

  expect(screen.getAllByRole('button')).toHaveLength(3)

  showLaunchStatus(menu, homeServices)

  expect(screen.queryByRole('button')).toBeNull()
  expect(screen.getByRole('progressbar')).toBeTruthy()
})

it('shows the saved games', () => {
  document.body.replaceChildren(menu)

  showSavedGames(menu, {
    root: document.body,
    state: createStateStore({ saves: {}, requestedIndex: null }),
    send: vi.fn(),
    actions: { choose: vi.fn(), deleteAutosave: vi.fn() },
  })

  expect(screen.getByRole('heading', { level: 1 })).toBeTruthy()
})
