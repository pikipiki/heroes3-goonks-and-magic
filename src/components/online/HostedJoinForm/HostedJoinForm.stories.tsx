import { expect } from 'storybook/test'
import { HostedJoinForm } from './HostedJoinForm'
import { createHostedJoinFixture } from './HostedJoinForm.fixture'
import type { Meta, StoryObj } from '@storybook/react-vite'

function connectToPreview(): Promise<void> {
  return Promise.resolve()
}

const meta = {
  title: 'En ligne/Rejoindre avec un code',
  component: HostedJoinForm,
  args: {
    services: createHostedJoinFixture(
      'fr',
      { kind: 'invite', pending: false },
      connectToPreview,
    ),
  },
} satisfies Meta<typeof HostedJoinForm>

export default meta

type Story = StoryObj<typeof meta>

const readInvitation: Story['play'] = async ({ canvas }) => {
  const input = canvas.getByRole('textbox', { name: 'Code d’invitation' })

  await expect(input).toHaveAccessibleDescription(
    /Les quatre lettres fournies par l’hôte/u,
  )
}

const readPersonal: Story['play'] = async ({ canvas }) => {
  const input = canvas.getByLabelText('Code personnel de reprise')

  await expect(input).toHaveAttribute('type', 'password')
  await expect(input).toHaveAccessibleDescription(
    /Retrouve ta place depuis un autre appareil/u,
  )
}

const rejectMatchNumber: Story['play'] = async ({ canvas, userEvent }) => {
  const input = canvas.getByRole('textbox', { name: 'Code d’invitation' })

  await userEvent.type(input, '#abcdef{Enter}')

  await expect(await canvas.findByRole('alert')).toHaveTextContent(
    'Ceci est le numéro de la partie.',
  )
  await expect(input).toBeInvalid()
}

const showWaiting: Story['play'] = async ({ canvas }) => {
  await expect(
    canvas.getByRole('textbox', { name: 'Code d’invitation' }),
  ).toBeDisabled()
  await expect(
    canvas.getByRole('button', { name: 'Rejoindre la partie' }),
  ).toBeDisabled()
  await expect(
    canvas.getByRole('button', { name: 'Mon code personnel' }),
  ).toBeDisabled()
}

export const Invitation: Story = { play: readInvitation }

export const Personnel: Story = {
  args: {
    services: createHostedJoinFixture(
      'fr',
      { kind: 'personal', pending: false },
      connectToPreview,
    ),
  },
  play: readPersonal,
}

export const ErreurDeSaisie: Story = { play: rejectMatchNumber }

export const Attente: Story = {
  args: {
    services: createHostedJoinFixture(
      'fr',
      { kind: 'invite', pending: true },
      connectToPreview,
    ),
  },
  play: showWaiting,
}
