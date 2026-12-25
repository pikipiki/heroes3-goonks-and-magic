import { expect, fn } from 'storybook/test'
import { CounterSetting } from './CounterSetting'
import type { Meta, StoryObj } from '@storybook/react-vite'

const meta = {
  title: 'Préparation/Compteur',
  component: CounterSetting,
  args: {
    name: 'players',
    title: 'Joueurs sur la nouvelle carte',
    unit: 'Joueurs sur la nouvelle carte',
    lessLabel: 'Diminuer le nombre de joueurs',
    moreLabel: 'Augmenter le nombre de joueurs',
    value: 2,
    lowest: 2,
    highest: 8,
    onChange: fn(),
  },
} satisfies Meta<typeof CounterSetting>

export default meta

type Story = StoryObj<typeof meta>

const addPlayer: Story['play'] = async ({
  args: { onChange },
  canvas,
  userEvent,
}) => {
  await expect(
    canvas.getByRole('button', { name: 'Diminuer le nombre de joueurs' }),
  ).toBeDisabled()

  await userEvent.click(
    canvas.getByRole('button', { name: 'Augmenter le nombre de joueurs' }),
  )

  await expect(onChange).toHaveBeenCalledWith(3)
}

export const Minimum: Story = { play: addPlayer }
