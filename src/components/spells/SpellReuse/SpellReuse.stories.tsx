import { expect, fn } from 'storybook/test'
import { SpellReuse } from './SpellReuse'
import type { Meta, StoryObj } from '@storybook/react-vite'

function iconOf(spellId: number): string {
  return `./web/h3-theme/spells/${spellId}.png`
}

const meta = {
  title: 'Sorts/Dernier sort',
  component: SpellReuse,
  args: {
    reuse: {
      hint: 'Flèche magique',
      spell: { id: 15, name: 'Flèche magique', cost: '5 mana' },
    },
    label: 'Réutiliser le dernier sort',
    busy: false,
    pictureOf: iconOf,
    onReuse: fn(),
  },
} satisfies Meta<typeof SpellReuse>

export default meta

type Story = StoryObj<typeof meta>

const reuseSpell: Story['play'] = async ({
  args: { onReuse },
  canvas,
  userEvent,
}) => {
  await userEvent.click(
    canvas.getByRole('button', { name: /^Flèche magique/u }),
  )

  await expect(onReuse).toHaveBeenCalledOnce()
}

const findBlocked: Story['play'] = async ({ args: { label }, canvas }) => {
  await expect(canvas.getByRole('button', { name: label })).toBeDisabled()
}

export const Disponible: Story = { play: reuseSpell }

export const AucunSort: Story = {
  args: { reuse: { hint: 'Aucun sort utilisé', spell: null } },
  play: findBlocked,
}
