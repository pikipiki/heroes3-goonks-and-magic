import { expect, fn } from 'storybook/test'
import { PanelHeader } from './PanelHeader'
import type { Meta, StoryObj } from '@storybook/react-vite'

const meta = {
  title: 'Mise en page/En-tête de panneau',
  component: PanelHeader,
  args: {
    title: 'Fort de la colline',
    titleId: 'panel-title',
    closeLabel: 'Fermer',
    onClose: fn(),
  },
} satisfies Meta<typeof PanelHeader>

export default meta

type Story = StoryObj<typeof meta>

const closePanel: Story['play'] = async ({
  args: { onClose },
  canvas,
  userEvent,
}) => {
  await userEvent.click(canvas.getByRole('button', { name: 'Fermer' }))

  await expect(onClose).toHaveBeenCalledOnce()
}

export const Ouvert: Story = { play: closePanel }

export const Verrouille: Story = { args: { closeDisabled: true } }
