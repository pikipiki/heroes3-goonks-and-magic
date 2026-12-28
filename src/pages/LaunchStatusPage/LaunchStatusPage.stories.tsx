import { useState } from 'react'
import { expect, fn } from 'storybook/test'
import { orderCodes } from '../../browser/engine/order-codes.mjs'
import { createStateStore } from '../../browser/engine/state-store.mjs'
import { getLanguage } from '../../browser/locale-state.mjs'
import { readMessage } from '../../i18n/messages'
import { Box } from '../../components/material/components.mjs'
import { LaunchStatusPage } from './LaunchStatusPage'
import type { Meta, StoryObj } from '@storybook/react-vite'
import type { ReactElement } from 'react'
import type { HomeState } from '../../browser/home-screen.types.mjs'
import type { LaunchStatusPageProps } from './LaunchStatusPage.types'

const LAUNCH_ACTION = orderCodes.openCampaigns

const OPENING: HomeState = {
  connecting: false,
  launch: { action: LAUNCH_ACTION, at: 0, failed: false },
  online: { device: false, hosted: false },
}

const FAILURE: HomeState = {
  ...OPENING,
  launch: { action: LAUNCH_ACTION, at: 0, failed: true },
}

function GameLaunch({
  services: { state, send, actions },
}: LaunchStatusPageProps): ReactElement {
  const [snapshot] = useState(() => createStateStore(state.read()))

  return (
    <Box component="main">
      <LaunchStatusPage services={{ state: snapshot, send, actions }} />
    </Box>
  )
}

const meta = {
  title: 'Pages/Ouverture de partie',
  component: LaunchStatusPage,
  render: GameLaunch,
  args: {
    services: {
      state: createStateStore(OPENING),
      send: fn(),
      actions: { openHostedMatch: fn(), restart: fn() },
    },
  },
} satisfies Meta<typeof LaunchStatusPage>

export default meta

type Story = StoryObj<typeof meta>

const waitForOptions: Story['play'] = async ({ canvas }) => {
  const label = readMessage('launch.opening', getLanguage())

  await expect(canvas.getByRole('progressbar', { name: label })).toBeVisible()
}

const restartLaunch: Story['play'] = async ({
  args: {
    services: {
      actions: { restart },
    },
  },
  canvas,
  userEvent,
}) => {
  const language = getLanguage()
  const message = readMessage('launch.failed', language)
  const label = readMessage('launch.restart', language)
  const button = canvas.getByRole('button', { name: label })

  await expect(canvas.getByRole('heading', { name: message })).toBeVisible()

  await userEvent.click(button)

  await expect(button).toBeDisabled()
  await expect(restart).toHaveBeenCalledOnce()
  await expect(restart).toHaveBeenCalledWith(LAUNCH_ACTION)
}

export const EnAttente: Story = { play: waitForOptions }

export const EchecRecuperable: Story = {
  args: {
    services: { ...meta.args.services, state: createStateStore(FAILURE) },
  },
  play: restartLaunch,
}
