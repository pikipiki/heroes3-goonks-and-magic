import { expect, fn } from 'storybook/test'
import { SetupHeader } from './SetupHeader'
import type { Meta, StoryObj } from '@storybook/react-vite'

const meta = {
  title: 'Préparation/En-tête',
  component: SetupHeader,
  args: {
    eyebrow: 'Héros Goonk',
    title: 'Reprendre la partie',
    selection: 'Le col du dragon',
    closeLabel: 'Fermer',
    onClose: fn(),
  },
} satisfies Meta<typeof SetupHeader>

export default meta

type Story = StoryObj<typeof meta>

const closeScreen: Story['play'] = async ({
  args: { closeLabel, onClose },
  canvas,
  userEvent,
}) => {
  await userEvent.click(canvas.getByRole('button', { name: closeLabel }))

  await expect(onClose).toHaveBeenCalledOnce()
}

const findHeldClose: Story['play'] = async ({
  args: { closeLabel },
  canvas,
}) => {
  await expect(canvas.getByRole('button', { name: closeLabel })).toBeDisabled()
}

export const Disponible: Story = { play: closeScreen }

export const Bloque: Story = {
  args: { closeDisabled: true },
  play: findHeldClose,
}
