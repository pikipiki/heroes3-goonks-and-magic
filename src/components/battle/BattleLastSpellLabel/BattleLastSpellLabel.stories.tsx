import { expect } from 'storybook/test'
import { BattleLastSpellLabel } from './BattleLastSpellLabel'

import type { Meta, StoryObj } from '@storybook/react-vite'

const META = {
  title: 'Combat/Dernier sort',
  component: BattleLastSpellLabel,
  args: { label: 'Dernier sort', spellName: 'Boule de feu' },
} satisfies Meta<typeof BattleLastSpellLabel>

export default META

type Story = StoryObj<typeof META>

const showLastSpell: Story['play'] = async ({ canvas }) => {
  const status = canvas.getByRole('status')

  await expect(status).toHaveTextContent('Dernier sort : Boule de feu')
}

export const DernierSort: Story = { play: showLastSpell }
