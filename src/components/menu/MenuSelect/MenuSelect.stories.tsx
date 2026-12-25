import { expect, fn, screen } from 'storybook/test'
import { MenuSelect } from './MenuSelect'
import type { Meta, StoryObj } from '@storybook/react-vite'

const meta = {
  title: 'Menu du jeu/Liste',
  component: MenuSelect,
  args: {
    label: 'Langue',
    choices: [
      { value: 'en', label: 'English' },
      { value: 'fr', label: 'Français' },
    ],
    value: 'fr',
    onChange: fn(),
  },
} satisfies Meta<typeof MenuSelect>

export default meta

type Story = StoryObj<typeof meta>

const chooseEnglish: Story['play'] = async ({
  args: { onChange },
  canvas,
  userEvent,
}) => {
  await userEvent.click(canvas.getByRole('combobox', { name: 'Langue' }))
  await userEvent.click(await screen.findByRole('option', { name: 'English' }))

  await expect(onChange).toHaveBeenCalledWith('en')
}

export const Disponible: Story = { play: chooseEnglish }

export const Bloquee: Story = { args: { disabled: true } }
