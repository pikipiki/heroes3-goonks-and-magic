import { expect, fn } from 'storybook/test'
import { HeroArmySlot } from './HeroArmySlot'
import type { Meta, StoryObj } from '@storybook/react-vite'

const meta = {
  title: 'Héros/Case d’armée',
  component: HeroArmySlot,
  args: {
    slot: 0,
    slotLabel: '#1',
    accessibleLabel: 'Emplacement libre #1',
    emptyLabel: 'Libre',
    selected: false,
    target: false,
    unit: null,
    paintCanvas: fn(),
  },
} satisfies Meta<typeof HeroArmySlot>

export default meta

type Story = StoryObj<typeof meta>

const findSlot: Story['play'] = async ({
  args: { accessibleLabel, paintCanvas, unit },
  canvas,
}) => {
  const slot = canvas.getByRole('button', { name: accessibleLabel })

  await expect(slot).toBeInTheDocument()

  if (unit !== null) {
    const portrait = canvas.getByRole('img', { name: unit.name })

    await expect(paintCanvas).toHaveBeenCalledWith(portrait)
  }
}

export const Libre: Story = { play: findSlot }

export const Occupee: Story = {
  args: {
    accessibleLabel: 'Archer × 6',
    selected: true,
    unit: {
      name: 'Archer',
      countLabel: '× 6',
      shooterLabel: 'À distance',
      portrait: {
        kind: 'canvas',
        creatureId: '4',
        creatureKey: 'core:archer',
        label: 'Archer',
      },
      stats: [
        { key: 'attack', label: 'Attaque', abbreviation: 'ATQ', value: '3' },
      ],
    },
  },
  play: findSlot,
}
