import { expect, fn } from 'storybook/test'
import { HallActions } from './HallActions'
import type { Meta, StoryObj } from '@storybook/react-vite'

const meta = {
  title: 'Recrutement/Actions du hall',
  component: HallActions,
  args: {
    purchase: {
      label: 'Recruter 3',
      unlocks: false,
      disabled: false,
    },
    detailsLabel: 'Fiche',
    recruitAllLabel: 'Tout recruter',
    canRecruitAll: true,
    onPurchase: fn(),
    onUnlock: fn(),
    onInspect: fn(),
    onRecruitAll: fn(),
  },
} satisfies Meta<typeof HallActions>

export default meta

type Story = StoryObj<typeof meta>

const recruit: Story['play'] = async ({
  args: { onPurchase, onRecruitAll, onUnlock },
  canvas,
  userEvent,
}) => {
  await userEvent.click(canvas.getByRole('button', { name: 'Recruter 3' }))
  await userEvent.click(canvas.getByRole('button', { name: 'Tout recruter' }))

  await expect(onPurchase).toHaveBeenCalledOnce()
  await expect(onRecruitAll).toHaveBeenCalledOnce()
  await expect(onUnlock).not.toHaveBeenCalled()
}

const unlock: Story['play'] = async ({
  args: { onPurchase, onUnlock },
  canvas,
  userEvent,
}) => {
  await userEvent.click(
    canvas.getByRole('button', { name: /^Comment débloquer/u }),
  )

  await expect(onUnlock).toHaveBeenCalledOnce()
  await expect(onPurchase).not.toHaveBeenCalled()
}

const findBusy: Story['play'] = async ({ canvas }) => {
  await expect(
    canvas.getByRole('button', { name: 'Recrutement…' }),
  ).toBeDisabled()
}

export const Recrutable: Story = { play: recruit }

export const Verrouillee: Story = {
  args: {
    purchase: {
      label: 'Comment débloquer',
      unlocks: true,
      disabled: false,
    },
  },
  play: unlock,
}

export const EnAttente: Story = {
  args: {
    purchase: {
      label: 'Recrutement…',
      unlocks: false,
      disabled: true,
    },
  },
  play: findBusy,
}
