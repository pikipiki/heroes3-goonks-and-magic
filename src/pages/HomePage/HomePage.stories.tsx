import { useState } from 'react'
import { expect, fn } from 'storybook/test'
import { orderCodes } from '../../browser/engine/order-codes.mjs'
import { createStateStore } from '../../browser/engine/state-store.mjs'
import { getLanguage } from '../../browser/locale-state.mjs'
import { readMessage } from '../../i18n/messages'
import { Box } from '../../components/material/components.mjs'
import { HomePage } from './HomePage'
import type { Meta, StoryObj } from '@storybook/react-vite'
import type { ReactElement } from 'react'
import type { HomeState } from '../../browser/home-screen.types.mjs'
import type { HomePageProps } from './HomePage.types'

const READY: HomeState = {
  connecting: false,
  launch: null,
  online: { device: false, hosted: false },
}

const OPENING: HomeState = {
  ...READY,
  launch: { action: orderCodes.openCampaigns, at: 0, failed: false },
}

function AdventureEntry({
  services: { state, actions, send },
}: HomePageProps): ReactElement {
  const [snapshot] = useState(() => createStateStore(state.read()))

  return (
    <Box component="main">
      <HomePage services={{ state: snapshot, actions, send }} />
    </Box>
  )
}

const meta = {
  title: 'Pages/Accueil',
  component: HomePage,
  render: AdventureEntry,
  args: {
    services: {
      state: createStateStore(READY),
      send: fn(),
      actions: { openHostedMatch: fn(), restart: fn() },
    },
  },
} satisfies Meta<typeof HomePage>

export default meta

type Story = StoryObj<typeof meta>

const beginAdventure: Story['play'] = async ({
  args: {
    services: { send },
  },
  canvas,
  userEvent,
}) => {
  const language = getLanguage()
  const title = readMessage('home.title', language)
  const adventure = readMessage('home.newGame', language)

  await expect(canvas.getByRole('heading', { name: title })).toBeVisible()

  await userEvent.click(canvas.getByRole('button', { name: adventure }))

  await expect(send).toHaveBeenCalledOnce()
  await expect(send).toHaveBeenCalledWith(orderCodes.openNewGame, 0)
}

const checkOpeningCampaign: Story['play'] = async ({ canvas }) => {
  const language = getLanguage()
  const campaign = readMessage('home.campaigns', language)
  const adventure = readMessage('home.newGame', language)

  await expect(
    canvas.getByRole('button', { name: campaign, busy: true }),
  ).toBeDisabled()
  await expect(canvas.getByRole('button', { name: adventure })).toBeDisabled()
}

export const MenuPrincipal: Story = { play: beginAdventure }

export const CampagneEnOuverture: Story = {
  args: {
    services: { ...meta.args.services, state: createStateStore(OPENING) },
  },
  play: checkOpeningCampaign,
}
