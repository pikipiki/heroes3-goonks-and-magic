import { expect, fn } from 'storybook/test'
import { createStateStore } from '../../../browser/engine/state-store.mjs'
import { CaveBuilderShell } from './CaveBuilderShell'

import type { Meta, StoryObj } from '@storybook/react-vite'

const DETACH_BODY = fn()
const ATTACH_BODY = fn(() => DETACH_BODY)

function translateStatus(status: string): string {
  return status
}

const META = {
  title: 'Ville/Fenêtre du Bâtisseur',
  component: CaveBuilderShell,
  args: {
    state: createStateStore({
      status: 'Status',
      canConfirm: true,
      selectedIndex: undefined,
    }),
    attachBody: ATTACH_BODY,
    translateStatus,
    onChoose: fn(),
    onClose: fn(),
    onConfirm: fn(),
  },
} satisfies Meta<typeof CaveBuilderShell>

export default META

type Story = StoryObj<typeof META>

const chooseOffer: Story['play'] = async ({
  args: { onConfirm },
  canvas,
  userEvent,
}) => {
  await userEvent.click(
    canvas.getByRole('button', { name: /^(Confirm|Confirmer)$/u }),
  )

  await expect(onConfirm).toHaveBeenCalledOnce()
}

export const Ouverte: Story = { play: chooseOffer }
