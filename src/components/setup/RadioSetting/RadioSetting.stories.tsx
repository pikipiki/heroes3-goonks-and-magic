import { expect, fn } from 'storybook/test'
import { RadioSetting } from './RadioSetting'
import type { Meta, StoryObj } from '@storybook/react-vite'

const COINS = './web/h3-theme/resource-gold.png'

const meta = {
  title: 'Préparation/Réglage à choix unique',
  component: RadioSetting,
  args: {
    title: 'Revenus de Joueur 1',
    choices: [
      { value: 100, label: '100 %', icon: COINS },
      { value: 85, label: '85 %', icon: COINS },
      { value: 70, label: '70 %', icon: COINS },
    ],
    value: 100,
    onChoose: fn(),
  },
} satisfies Meta<typeof RadioSetting>

export default meta

type Story = StoryObj<typeof meta>

const chooseLowerIncome: Story['play'] = async ({
  args: { onChoose },
  canvas,
  userEvent,
}) => {
  await userEvent.click(canvas.getByRole('radio', { name: '85 %' }))

  await expect(onChoose).toHaveBeenCalledWith(85)
}

const findLockedChoices: Story['play'] = async ({ canvas }) => {
  await expect(canvas.getByRole('radio', { name: '85 %' })).toBeDisabled()
}

export const Disponible: Story = { play: chooseLowerIncome }

export const Verrouille: Story = {
  args: { disabled: true },
  play: findLockedChoices,
}
