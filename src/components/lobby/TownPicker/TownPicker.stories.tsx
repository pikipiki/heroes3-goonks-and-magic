import { expect, fn, screen } from 'storybook/test'
import { TownPicker } from './TownPicker'
import type { Meta, StoryObj } from '@storybook/react-vite'

const meta = {
  title: 'Salon/Choix du château',
  component: TownPicker,
  args: {
    open: true,
    container: document.body,
    labels: { title: 'Ton château', close: 'Fermer', back: 'Retour' },
    towns: [
      {
        id: 0,
        name: 'Château',
        backdrop: './web/h3-theme/lobby/castle.webp',
        crest: './web/town/castle/structures/castle.webp',
      },
      {
        id: 8,
        name: 'Conflux',
        backdrop: './web/h3-theme/lobby/conflux.webp',
        crest: './web/town/conflux/structures/castle.webp',
      },
    ],
    chosen: 8,
    onChoose: fn(),
    onClose: fn(),
  },
} satisfies Meta<typeof TownPicker>

export default meta

type Story = StoryObj<typeof meta>

const chooseCastle: Story['play'] = async ({
  args: { onChoose },
  userEvent,
}) => {
  await userEvent.click(screen.getByRole('button', { name: 'Château' }))

  await expect(onChoose).toHaveBeenCalledWith(0)
}

export const Ouvert: Story = { play: chooseCastle }
