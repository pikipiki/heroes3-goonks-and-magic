import { expect, fn } from 'storybook/test'
import { createStateStore } from '../../../browser/engine/state-store.mjs'
import { HeroArmyPanel } from './HeroArmyPanel'
import type { Meta, StoryObj } from '@storybook/react-vite'
import type { HeroArmyPanelState } from './HeroArmyPanel.types'

const EMPTY_ARMY: HeroArmyPanelState = {
  slots: [],
  upgradeLabel: 'Tout améliorer',
  upgradeDisabled: true,
}

const meta = {
  title: 'Héros/Panneau d’armée',
  component: HeroArmyPanel,
  args: { state: createStateStore(EMPTY_ARMY), onUpgradeAll: fn() },
} satisfies Meta<typeof HeroArmyPanel>

export default meta
type Story = StoryObj<typeof meta>

const verifyUnavailableUpgrade: Story['play'] = async ({ canvas }) => {
  await expect(
    canvas.getByRole('button', { name: EMPTY_ARMY.upgradeLabel }),
  ).toBeDisabled()
}

export const Vide: Story = { play: verifyUnavailableUpgrade }
