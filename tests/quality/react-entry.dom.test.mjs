import { screen } from 'storybook/test'
import { afterEach, expect, it, vi } from 'vitest'
import {
  disposeMaterialRoot,
  renderMarkup,
  showCampaignCatalogue,
} from '../../src/main.tsx'
import { createStateStore } from '../../web/engine/state-store.mjs'

const menu = document.createElement('main')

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
