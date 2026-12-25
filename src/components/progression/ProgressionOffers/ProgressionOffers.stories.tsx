import { expect, fn } from 'storybook/test'
import { ProgressionOffers } from './ProgressionOffers'
import type { Meta, StoryObj } from '@storybook/react-vite'

const meta = {
  title: 'Progression/Améliorations',
  component: ProgressionOffers,
  args: {
    offers: [
      {
        index: 0,
        label: 'Vitalité\n+15 %',
        icon: null,
        effects: [],
        selected: true,
        disabled: false,
        status: '✓ Sélectionnée',
      },
      {
        index: 1,
        label: 'Combattant',
        icon: null,
        effects: ['Profil de départ · Attaque +20 %'],
        selected: false,
        disabled: false,
        status: 'Choisir',
      },
      {
        index: 2,
        label: 'Bannière de garde',
        icon: 4,
        effects: [],
        selected: false,
        disabled: true,
        status: 'Choisir',
      },
    ],
    paintIcon: fn(),
    onChoose: fn(),
  },
} satisfies Meta<typeof ProgressionOffers>

export default meta

type Story = StoryObj<typeof meta>

const chooseCareer: Story['play'] = async ({
  args: { onChoose },
  canvas,
  userEvent,
}) => {
  await userEvent.click(canvas.getByRole('button', { name: /^Combattant/u }))

  await expect(onChoose).toHaveBeenCalledWith(1)
  await expect(
    canvas.getByRole('button', { name: /^Bannière de garde/u }),
  ).toBeDisabled()
}

export const Choix: Story = { play: chooseCareer }
