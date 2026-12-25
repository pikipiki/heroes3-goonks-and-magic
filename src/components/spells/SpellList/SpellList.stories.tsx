import { expect, fn } from 'storybook/test'
import { SpellList } from './SpellList'
import type { Meta, StoryObj } from '@storybook/react-vite'

function findNoPicture(): null {
  return null
}

function iconOf(spellId: number): string {
  return `./web/h3-theme/spells/${spellId}.png`
}

const meta = {
  title: 'Sorts/Liste des sorts',
  component: SpellList,
  args: {
    label: 'Sorts',
    emptyLabel: 'Aucun sort dans cette catégorie.',
    spells: [
      {
        id: 15,
        rowKey: '15',
        name: 'Flèche magique',
        cost: '5 mana',
        enabled: true,
        selected: true,
      },
      {
        id: 41,
        rowKey: '41',
        name: 'Bénédiction',
        cost: '50 mana',
        enabled: false,
        selected: false,
      },
    ],
    pictures: { icon: iconOf, findNative: findNoPicture },
    onChoose: fn(),
  },
} satisfies Meta<typeof SpellList>

export default meta

type Story = StoryObj<typeof meta>

const chooseSpell: Story['play'] = async ({
  args: { onChoose },
  canvas,
  userEvent,
}) => {
  const blessing = canvas.getByRole('button', { name: /^Bénédiction/u })

  await userEvent.click(blessing)

  await expect(onChoose).toHaveBeenCalledWith(41)
  await expect(blessing).toHaveFocus()
}

const findEmptyMessage: Story['play'] = async ({
  args: { emptyLabel },
  canvas,
}) => {
  await expect(canvas.getByText(emptyLabel)).toBeVisible()
}

export const Remplie: Story = { play: chooseSpell }

export const Vide: Story = { args: { spells: [] }, play: findEmptyMessage }
