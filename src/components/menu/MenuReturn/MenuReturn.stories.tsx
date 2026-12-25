import { expect, fn } from 'storybook/test'
import { MenuReturn } from './MenuReturn'
import type { Meta, StoryObj } from '@storybook/react-vite'

const meta = {
  title: 'Menu du jeu/Retour',
  component: MenuReturn,
  args: { label: 'Retour', onReturn: fn() },
} satisfies Meta<typeof MenuReturn>

export default meta

type Story = StoryObj<typeof meta>

const goBack: Story['play'] = async ({
  args: { onReturn },
  canvas,
  userEvent,
}) => {
  await userEvent.click(canvas.getByRole('button', { name: 'Retour' }))

  await expect(onReturn).toHaveBeenCalledOnce()
}

export const Barre: Story = { play: goBack }
