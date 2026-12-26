import { expect, fn } from 'storybook/test'
import { CaveBuilderLauncher } from './CaveBuilderLauncher'

import type { Meta, StoryObj } from '@storybook/react-vite'

const META = {
  title: 'Ville/Lanceur du Bâtisseur',
  component: CaveBuilderLauncher,
  args: { onOpen: fn() },
} satisfies Meta<typeof CaveBuilderLauncher>

export default META

type Story = StoryObj<typeof META>

const openBuilder: Story['play'] = async ({
  args: { onOpen },
  canvas,
  userEvent,
}) => {
  await userEvent.click(canvas.getByRole('button'))

  await expect(onOpen).toHaveBeenCalledOnce()
}

export const Lanceur: Story = { play: openBuilder }
