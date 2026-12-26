import { expect, fn } from 'storybook/test'
import { ScreenHeader } from './ScreenHeader'
import type { Meta, StoryObj } from '@storybook/react-vite'

const meta = {
  title: 'Mise en page/En-tête de page',
  component: ScreenHeader,
  args: {
    title: 'Votre aventure',
    hint: 'Choisissez une carte et une difficulté.',
    closeLabel: 'Fermer les réglages',
    onClose: fn(),
  },
} satisfies Meta<typeof ScreenHeader>

export default meta

type Story = StoryObj<typeof meta>

const closeSettings: Story['play'] = async ({
  args: { title, hint, closeLabel, onClose },
  canvas,
  userEvent,
}) => {
  await expect(
    canvas.getByRole('heading', { name: title, level: 1 }),
  ).toBeVisible()
  await expect(canvas.getByText(hint)).toBeVisible()

  await userEvent.click(canvas.getByRole('button', { name: closeLabel }))

  await expect(onClose).toHaveBeenCalledOnce()
}

export const Aventure: Story = { play: closeSettings }
