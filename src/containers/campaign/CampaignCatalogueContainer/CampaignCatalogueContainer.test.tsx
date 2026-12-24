import { screen, userEvent } from 'storybook/test'
import { expect, it, vi } from 'vitest'
import { mountHost } from '../../../../tests/quality/screen-fixture.mjs'
import { createStateStore } from '../../../browser/engine/state-store.mjs'
import { showCampaignCatalogue } from '../../../main'
import type { CampaignCatalogueState } from '../../../browser/engine/campaign-schema.mjs'
import type { Language } from '../../../browser/locale-state.mjs'

function openCatalogue() {
  const state = createStateStore<CampaignCatalogueState>({})
  const language = createStateStore<Language>('fr')
  const send = vi.fn()
  showCampaignCatalogue(mountHost(), { state, language, send })
  return { state, language, send }
}

it('follows the engine state and sends the named orders', async () => {
  const user = userEvent.setup()
  const { state, send } = openCatalogue()
  expect(
    screen.getByText('Aucune campagne compatible n’est installée.'),
  ).toBeTruthy()

  state.publish({ campaigns: [{ index: 4, name: 'Gelu' }] })
  await user.click(await screen.findByRole('button', { name: 'Gelu' }))
  expect(send).toHaveBeenCalledExactlyOnceWith(52, 4)

  send.mockClear()
  await user.click(screen.getByRole('button', { name: 'Fermer' }))
  expect(send).toHaveBeenCalledExactlyOnceWith(0)
})

it('keeps the same buttons when the engine repeats its state', async () => {
  const { state, language } = openCatalogue()
  state.publish({ campaigns: [{ index: 4, name: 'Gelu' }] })
  const campaign = await screen.findByRole('button', { name: 'Gelu' })
  state.publish({ campaigns: [{ index: 4, name: 'Gelu' }] })
  language.publish('en')
  expect(await screen.findByRole('heading', { name: 'Campaigns' })).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Gelu' })).toBe(campaign)
})
