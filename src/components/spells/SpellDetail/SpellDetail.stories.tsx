import { expect } from 'storybook/test'
import { SpellDetail } from './SpellDetail'
import type { Meta, StoryObj } from '@storybook/react-vite'

function findNoPicture(): null {
  return null
}

const ARROW = {
  id: 15,
  name: 'Flèche magique',
  summary: 'Niveau 1 · 5 mana',
  target: { kind: 'enemy', symbol: '✦', label: 'Ennemi' },
  description: 'Inflige des dégâts à une troupe ennemie.',
  warning: '',
}

const REFUSAL = 'Mana insuffisant'

function iconOf(spellId: number): string {
  return `./web/h3-theme/spells/${spellId}.png`
}

const meta = {
  title: 'Sorts/Détail du sort',
  component: SpellDetail,
  args: {
    spell: ARROW,
    emptyLabel: 'Choisis un sort pour voir ses effets.',
    pictures: { icon: iconOf, findNative: findNoPicture },
  },
} satisfies Meta<typeof SpellDetail>

export default meta

type Story = StoryObj<typeof meta>

const findSpell: Story['play'] = async ({ canvas }) => {
  await expect(canvas.getByRole('heading', { name: ARROW.name })).toBeVisible()
  await expect(canvas.getByText(ARROW.description)).toBeVisible()
}

const findRefusal: Story['play'] = async ({ canvas }) => {
  await expect(canvas.getByText(REFUSAL)).toBeVisible()
}

const findAdvice: Story['play'] = async ({ args: { emptyLabel }, canvas }) => {
  await expect(canvas.getByText(emptyLabel)).toBeVisible()
}

export const Choisi: Story = { play: findSpell }

export const Refuse: Story = {
  args: { spell: { ...ARROW, warning: REFUSAL } },
  play: findRefusal,
}

export const AucunChoix: Story = { args: { spell: null }, play: findAdvice }
