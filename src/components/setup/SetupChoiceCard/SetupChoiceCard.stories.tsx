import { expect, fn } from 'storybook/test'
import { Box } from '../../../components/material/components.mjs'
import { SetupChoiceCard } from './SetupChoiceCard'
import type { Meta, StoryObj } from '@storybook/react-vite'

const meta = {
  title: 'Préparation/Carte de choix',
  component: SetupChoiceCard,
  args: {
    title: 'Partie sauvegardée',
    summary: 'Partie sauvegardée',
    choice: 'Le col du dragon',
    hint: 'Choisir une sauvegarde ›',
    picture: (
      <Box
        component="img"
        className="lobby-map-emblem"
        src="./web/h3-theme/adventure-map.svg"
        alt=""
      />
    ),
    onOpen: fn(),
  },
} satisfies Meta<typeof SetupChoiceCard>

export default meta

type Story = StoryObj<typeof meta>

const openChoices: Story['play'] = async ({
  args: { onOpen },
  canvas,
  userEvent,
}) => {
  await userEvent.click(canvas.getByRole('button'))

  await expect(onOpen).toHaveBeenCalledOnce()
}

const findWaitMessage: Story['play'] = async ({ canvas }) => {
  await expect(canvas.getByRole('button')).toBeDisabled()

  await expect(canvas.getByText('Chargement des scénarios…')).toBeVisible()
}

export const Disponible: Story = { play: openChoices }

export const Attente: Story = {
  args: {
    busyMessage: 'Chargement des scénarios…',
    hint: 'Patiente…',
    disabled: true,
  },
  play: findWaitMessage,
}
