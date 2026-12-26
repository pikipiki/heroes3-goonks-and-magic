import { expect, fn } from 'storybook/test'
import { createStateStore } from '../../browser/engine/state-store.mjs'
import { ArmyUpgradePage } from './ArmyUpgradePage'
import type { Meta, StoryObj } from '@storybook/react-vite'
import type { ArmyUpgradeViewState } from './ArmyUpgradePage.types'

const QUOTE: ArmyUpgradeViewState = {
  rows: [
    {
      key: 'first',
      fromName: 'Piquier',
      name: 'Hallebardier',
      count: 10,
      portrait: undefined,
    },
  ],
  prices: [{ name: 'Or', picture: '', amount: '500' }],
  status: 'Confirme le coût total de toutes les évolutions intermédiaires.',
  unavailable: false,
  pending: false,
  canConfirm: true,
}

const meta = {
  title: 'Héros/Devis d’amélioration',
  component: ArmyUpgradePage,
  args: {
    state: createStateStore(QUOTE),
    actions: { confirm: fn(), close: fn() },
    paintCanvas: fn(),
  },
} satisfies Meta<typeof ArmyUpgradePage>

export default meta
type Story = StoryObj<typeof meta>

const verifyAvailableQuote: Story['play'] = async ({ canvas }) => {
  await expect(
    canvas.getByRole('button', {
      name: /Confirm upgrades|Confirmer les améliorations/u,
    }),
  ).toBeEnabled()
}

const verifyUnavailableQuote: Story['play'] = async ({ canvas }) => {
  await expect(canvas.getAllByRole('button')).toHaveLength(1)
}

export const Disponible: Story = { play: verifyAvailableQuote }

export const Indisponible: Story = {
  args: {
    state: createStateStore({
      ...QUOTE,
      rows: [],
      prices: [],
      unavailable: true,
      canConfirm: false,
      status: 'Ce héros ne se trouve dans aucun château.',
    }),
  },
  play: verifyUnavailableQuote,
}
