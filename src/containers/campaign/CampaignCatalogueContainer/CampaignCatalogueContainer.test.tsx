import { act, render, screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { beforeEach, expect, it, vi } from 'vitest'
import { orderCodes } from '../../../browser/engine/order-codes.mjs'
import { createStateStore } from '../../../browser/engine/state-store.mjs'
import { localeSession } from '../../../browser/locale-state.mjs'
import { ScreenServicesProvider } from '../../../providers/ScreenServicesProvider/ScreenServicesProvider'
import { CampaignCatalogueContainer } from './CampaignCatalogueContainer'
import type { CampaignCatalogueState } from '../../../browser/engine/campaign-schema.mjs'

const GELU = { index: 4, name: 'Gelu' }

function renderCatalogue(initial: CampaignCatalogueState) {
  const state = createStateStore(initial)
  const send = vi.fn()

  render(
    <ScreenServicesProvider services={{ send }}>
      <CampaignCatalogueContainer state={state} />
    </ScreenServicesProvider>,
  )

  return { state, send }
}

beforeEach(() => {
  localeSession.language = 'fr'
})

it('sends the order of the chosen campaign, then closes the list', async () => {
  const user = userEvent.setup()
  const { send } = renderCatalogue({ campaigns: [GELU] })

  await user.click(screen.getByRole('button', { name: 'Gelu' }))

  expect(send).toHaveBeenLastCalledWith(orderCodes.chooseCampaign, 4)

  await user.click(screen.getByRole('button', { name: 'Fermer' }))

  expect(send).toHaveBeenLastCalledWith(orderCodes.cancel)
  expect(send).toHaveBeenCalledTimes(2)
})

it('follows the engine state', () => {
  const { state } = renderCatalogue({})

  expect(
    screen.getByText('Aucune campagne compatible n’est installée.'),
  ).toBeInTheDocument()

  act(() => state.publish({ campaigns: [GELU] }))

  expect(screen.getByRole('button', { name: 'Gelu' })).toBeInTheDocument()
})
