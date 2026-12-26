import { expect, fn, waitFor, within } from 'storybook/test'
import { AVAILABLE_ARMY_DOCK } from '../../../../tests/quality/hero-army-dock-fixtures.mjs'
import { HeroArmyDock } from './HeroArmyDock'
import type { Meta, StoryObj } from '@storybook/react-vite'
import type {
  HeroArmyDockActions,
  HeroArmyDockState,
} from './HeroArmyDock.types'

const ACTIONS: HeroArmyDockActions = {
  onEquipment: fn(),
  onManage: fn(),
  onInspect: fn(),
  onToggleSplit: fn(),
  onTypeSplit: fn(),
  onStepSplit: fn(),
}

const meta = {
  title: 'Héros/Actions de l’armée',
  component: HeroArmyDock,
  args: { state: AVAILABLE_ARMY_DOCK, actions: ACTIONS },
} satisfies Meta<typeof HeroArmyDock>

export default meta

type Story = StoryObj<typeof meta>

const verifyMenuNavigation: Story['play'] = async ({
  args: { state },
  canvas,
  userEvent,
}) => {
  const { labels } = state
  const opener = canvas.getByRole('button', { name: labels.moreAccessible })

  await userEvent.click(opener)

  const menu = await canvas.findByRole('menu')
  const equipment = within(menu).getByRole('menuitem', {
    name: labels.equipment,
  })

  await waitFor(() => expect(equipment).toHaveFocus())
  await expect(
    within(menu).getByRole('menuitem', { name: labels.manage }),
  ).toBeEnabled()
  await userEvent.keyboard('{Escape}')
  await waitFor(() => expect(opener).toHaveFocus())
  await expect(canvas.queryByRole('menu')).not.toBeInTheDocument()
}

const verifySplitQuantity: Story['play'] = async ({
  args: { state },
  canvas,
}) => {
  const { labels } = state

  await expect(
    canvas.getByRole('checkbox', { name: labels.split }),
  ).toBeChecked()
  await expect(
    canvas.getByRole('spinbutton', { name: labels.quantity }),
  ).toHaveValue(5)
}

const openActionsMenu: Story['play'] = async ({
  args: { state },
  canvas,
  userEvent,
}) => {
  await userEvent.click(
    canvas.getByRole('button', { name: state.labels.moreAccessible }),
  )

  const menu = await canvas.findByRole('menu')

  await expect(menu).toBeVisible()
}

export const Plus: Story = { play: verifyMenuNavigation }

export const Scinder: Story = {
  args: {
    state: {
      ...AVAILABLE_ARMY_DOCK,
      showEquipment: false,
      split: { amount: 5, maximum: 9, revision: 1 },
    },
  },
  play: verifySplitQuantity,
}

export const PlusOuvert: Story = { play: openActionsMenu }
