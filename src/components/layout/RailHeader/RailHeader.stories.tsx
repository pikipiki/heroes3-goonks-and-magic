import { expect, fn } from 'storybook/test'
import { Button } from '../../../components/material/components.mjs'
import { RailHeader } from './RailHeader'
import type { Meta, StoryObj } from '@storybook/react-vite'

const meta = {
  title: 'Mise en page/En-tête de colonne',
  component: RailHeader,
  args: {
    title: 'Tour de magie',
    titleId: 'titre',
    closeLabel: 'Fermer',
    onClose: fn(),
  },
} satisfies Meta<typeof RailHeader>

export default meta

type Story = StoryObj<typeof meta>

const closeScreen: Story['play'] = async ({
  args: { closeLabel, onClose, title },
  canvas,
  userEvent,
}) => {
  await expect(canvas.getByRole('heading', { name: title })).toBeVisible()
  await userEvent.click(canvas.getByRole('button', { name: closeLabel }))

  await expect(onClose).toHaveBeenCalledOnce()
}

export const Titre: Story = { play: closeScreen }

export const CroixPleine: Story = {
  args: { closeFilled: true },
  play: closeScreen,
}

const findAction: Story['play'] = async ({ canvas }) => {
  await expect(
    canvas.getByRole('button', { name: 'Banque de prêts' }),
  ).toBeVisible()
}

export const AvecAction: Story = {
  args: { action: <Button type="button">Banque de prêts</Button> },
  play: findAction,
}
