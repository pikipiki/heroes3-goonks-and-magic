import { expect } from 'storybook/test'
import { Button } from '../../../components/material/components.mjs'
import { CommanderMasteryRow } from './CommanderMasteryRow'

import type { Meta, StoryObj } from '@storybook/react-vite'

const META = {
  title: 'Héros/Ligne de maîtrise',
  component: CommanderMasteryRow,
  args: {
    skillId: 1,
    name: 'Attaque',
    icon: <span aria-hidden="true">★</span>,
    rank: <span>2/5</span>,
    action: (
      <Button type="button" variant="outlined">
        Améliorer
      </Button>
    ),
  },
} satisfies Meta<typeof CommanderMasteryRow>

export default META

type Story = StoryObj<typeof META>

const playAction: Story['play'] = async ({ canvas, userEvent }) => {
  await userEvent.click(canvas.getByRole('button', { name: 'Améliorer' }))

  await expect(canvas.getByRole('button', { name: 'Améliorer' })).toBeVisible()
}

export const LigneDeMaîtrise: Story = { play: playAction }
