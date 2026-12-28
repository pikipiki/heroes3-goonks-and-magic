import { useState } from 'react'
import { expect, fn, within } from 'storybook/test'
import { orderCodes } from '../../browser/engine/order-codes.mjs'
import { createStateStore } from '../../browser/engine/state-store.mjs'
import { getLanguage } from '../../browser/locale-state.mjs'
import { readMessage } from '../../i18n/messages'
import { Box } from '../../components/material/components.mjs'
import { CampaignCataloguePage } from './CampaignCataloguePage'
import type { Meta, StoryObj } from '@storybook/react-vite'
import type { ReactElement } from 'react'
import type { CampaignCataloguePageProps } from './CampaignCataloguePage.types'

const CAMPAIGN = { index: 4, name: 'Gelu' }

function Catalogue({
  services: { state, send },
}: CampaignCataloguePageProps): ReactElement {
  const [snapshot] = useState(() => createStateStore(state.read()))

  return (
    <Box component="main">
      <CampaignCataloguePage services={{ state: snapshot, send }} />
    </Box>
  )
}

const meta = {
  title: 'Pages/Catalogue des campagnes',
  component: CampaignCataloguePage,
  render: Catalogue,
  args: {
    services: {
      state: createStateStore({ campaigns: [CAMPAIGN] }),
      send: fn(),
    },
  },
} satisfies Meta<typeof CampaignCataloguePage>

export default meta

type Story = StoryObj<typeof meta>

const chooseCampaign: Story['play'] = async ({
  args: {
    services: { send },
  },
  canvas,
  userEvent,
}) => {
  const language = getLanguage()
  const title = readMessage('campaign.title', language)
  const label = readMessage('campaign.available', language)
  const campaigns = canvas.getByRole('group', { name: label })
  const choice = within(campaigns).getByRole('button', { name: CAMPAIGN.name })

  await expect(canvas.getByRole('heading', { name: title })).toBeVisible()

  await userEvent.click(choice)

  await expect(send).toHaveBeenCalledOnce()
  await expect(send).toHaveBeenCalledWith(
    orderCodes.chooseCampaign,
    CAMPAIGN.index,
  )
}

const showEmptyCatalogue: Story['play'] = async ({ canvas }) => {
  const language = getLanguage()
  const label = readMessage('campaign.available', language)
  const campaigns = canvas.getByRole('group', { name: label })
  const empty = readMessage('campaign.none', language)

  await expect(within(campaigns).getByText(empty)).toBeVisible()
  await expect(within(campaigns).queryByRole('button')).not.toBeInTheDocument()
}

export const CampagneDisponible: Story = { play: chooseCampaign }

export const CatalogueVide: Story = {
  args: {
    services: {
      state: createStateStore({ campaigns: [] }),
      send: fn(),
    },
  },
  play: showEmptyCatalogue,
}
