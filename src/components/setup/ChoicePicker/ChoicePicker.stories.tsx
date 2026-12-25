import { expect, fn, screen, waitFor } from 'storybook/test'
import { ChoicePicker } from './ChoicePicker'
import type { Meta, StoryObj } from '@storybook/react-vite'

const meta = {
  title: 'Préparation/Liste de choix',
  component: ChoicePicker,
  args: {
    open: true,
    container: document.body,
    labels: {
      title: 'Partie sauvegardée',
      close: 'Fermer',
      back: 'Retour',
      search: 'Rechercher',
      searchField: 'Rechercher des choix',
      searchHint: 'Rechercher…',
      empty: 'Aucun choix correspondant.',
    },
    picture: './web/h3-theme/adventure-map.svg',
    choices: [
      { id: 0, label: 'Forêt enchantée' },
      { id: 1, label: 'Le col du dragon' },
    ],
    onChoose: fn(),
    onClose: fn(),
  },
} satisfies Meta<typeof ChoicePicker>

export default meta

type Story = StoryObj<typeof meta>

const chooseForest: Story['play'] = async ({
  args: { onChoose },
  userEvent,
}) => {
  await userEvent.type(screen.getByRole('searchbox'), 'foret')
  await userEvent.click(screen.getByRole('button', { name: 'Forêt enchantée' }))

  await expect(onChoose).toHaveBeenCalledOnce()
}

const searchUnknownChoice: Story['play'] = async ({
  args: { labels },
  userEvent,
}) => {
  await userEvent.type(screen.getByRole('searchbox'), 'château')

  const message = screen.getByText(labels.empty)

  await waitFor(() => expect(message).toBeVisible())
}

export const Recherche: Story = { play: chooseForest }

export const SansResultat: Story = { play: searchUnknownChoice }
