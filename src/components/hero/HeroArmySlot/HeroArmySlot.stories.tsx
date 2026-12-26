import { expect } from 'storybook/test'
import { paintCreaturePortrait } from '../../../browser/creature-portraits.mjs'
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
    paintCanvas: paintCreaturePortrait,
  },
} satisfies Meta<typeof HeroArmySlot>

export default meta

type Story = StoryObj<typeof meta>

const findSlot: Story['play'] = async ({
  args: { accessibleLabel },
  canvas,
}) => {
  await expect(
    canvas.getByRole('button', { name: accessibleLabel }),
  ).toBeInTheDocument()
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
