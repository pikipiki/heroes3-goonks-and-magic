import { expect, fn } from 'storybook/test'
import { HillFortTroop } from './HillFortTroop'
import type { Meta, StoryObj } from '@storybook/react-vite'

const TROOP = {
  slot: 0,
  name: 'Piquier',
  label: 'Piquier × 12',
  details: 'Hallebardier',
  cost: [0, 0, 0, 0, 0, 0, 360],
  checked: false,
  disabled: false,
}

const meta = {
  title: 'Ville/Troupe du fort de la colline',
  component: HillFortTroop,
  args: { troop: TROOP, price: '360', onToggle: fn() },
} satisfies Meta<typeof HillFortTroop>

export default meta

type Story = StoryObj<typeof meta>

const chooseTroop: Story['play'] = async ({
  args: { onToggle },
  canvas,
  userEvent,
}) => {
  await userEvent.click(canvas.getByRole('checkbox', { name: 'Piquier' }))

  await expect(onToggle).toHaveBeenCalledOnce()
}

export const Disponible: Story = { play: chooseTroop }

export const Choisie: Story = { args: { troop: { ...TROOP, checked: true } } }

export const Maximale: Story = {
  args: {
    troop: { ...TROOP, details: 'Évolution maximale', disabled: true },
    price: null,
  },
}
