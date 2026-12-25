import { expect, fn } from 'storybook/test'
import { ToggleSetting } from './ToggleSetting'
import type { Meta, StoryObj } from '@storybook/react-vite'

const meta = {
  title: 'Menu du jeu/Réglage à cocher',
  component: ToggleSetting,
  args: {
    label: 'Déplacement en un clic',
    help: 'Un clic sur une destination part directement.',
    checked: false,
    onChange: fn(),
  },
} satisfies Meta<typeof ToggleSetting>

export default meta

type Story = StoryObj<typeof meta>

const checkSetting: Story['play'] = async ({
  args: { onChange },
  canvas,
  userEvent,
}) => {
  const setting = canvas.getByRole('checkbox', {
    name: 'Déplacement en un clic',
  })

  await expect(setting).toHaveAccessibleDescription(/part directement/u)

  await userEvent.click(setting)

  await expect(onChange).toHaveBeenCalledWith(true)
}

export const AvecImage: Story = {
  args: { picture: './web/h3-theme/resource-gold.png' },
  play: checkSetting,
}

export const SansImage: Story = {
  args: { label: 'Estimation des pertes', checked: true },
}
