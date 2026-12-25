import { expect, fn } from 'storybook/test'
import { SpellArchive } from './SpellArchive'
import type { Meta, StoryObj } from '@storybook/react-vite'

const ARROW = {
  id: 15,
  name: 'Projectile magique',
  description: 'Un projectile frappe la créature choisie.',
  picture: './web/h3-theme/spells/15.png',
}

const HASTE = { id: 53, name: 'Hâte', description: '', picture: '' }

const meta = {
  title: 'Guildes/Sorts du niveau',
  component: SpellArchive,
  args: {
    spells: [ARROW, HASTE],
    selected: ARROW,
    action: null,
    onChoose: fn(),
  },
} satisfies Meta<typeof SpellArchive>

export default meta

type Story = StoryObj<typeof meta>

const chooseSpell: Story['play'] = async ({
  args: { onChoose },
  canvas,
  userEvent,
}) => {
  const haste = canvas.getByRole('button', { name: HASTE.name })

  await userEvent.click(haste)

  await expect(onChoose).toHaveBeenCalledWith(HASTE.id)
  await expect(haste).toHaveFocus()
}

export const Niveau: Story = { play: chooseSpell }

export const SansDescription: Story = { args: { selected: HASTE } }
