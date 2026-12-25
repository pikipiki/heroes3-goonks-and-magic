import { expect, fn } from 'storybook/test'
import { MithrilOffer } from './MithrilOffer'
import type { Meta, StoryObj } from '@storybook/react-vite'
import type { MithrilOfferView } from '../../../utils/mithrilView.types'

const mineView: MithrilOfferView = {
  offer: {
    id: 4,
    name: 'Mine d’or',
    kind: 0,
    choice: 0,
    cost: 4,
    available: true,
    active: false,
    protection: false,
    days: 0,
    x: 12,
    y: 34,
  },
  place: '(12, 34)',
  effect: 'Production doublée pendant 7 jours',
  details: ['1000 Or / jour'],
  terrain: null,
  status: '',
  purchaseLabel: 'Améliorer · 4 Mithril',
  isLocked: false,
  canPurchase: true,
}

const meta = {
  title: 'Mithril/Site à améliorer',
  component: MithrilOffer,
  args: {
    view: mineView,
    terrainLabel: 'Terrain de siège',
    onSelectTerrain: fn(),
    onPurchase: fn(),
  },
} satisfies Meta<typeof MithrilOffer>

export default meta

type Story = StoryObj<typeof meta>

const buyEnhancement: Story['play'] = async ({
  args: { onPurchase },
  canvas,
  userEvent,
}) => {
  await userEvent.click(canvas.getByRole('button', { name: /^Améliorer/u }))

  await expect(onPurchase).toHaveBeenCalledOnce()
}

export const Mine: Story = { play: buyEnhancement }

export const DejaAmeliore: Story = {
  args: { view: { ...mineView, status: '5 jours restants' } },
}

export const Ville: Story = {
  args: {
    view: {
      ...mineView,
      terrain: {
        value: '1',
        choices: [
          { value: '0', label: 'Terres saintes · 3 Mithril' },
          { value: '1', label: 'Trèfles · 4 Mithril' },
        ],
      },
    },
  },
}
