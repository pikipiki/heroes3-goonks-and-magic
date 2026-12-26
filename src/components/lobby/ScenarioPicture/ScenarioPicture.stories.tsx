import { expect } from 'storybook/test'
import { ScenarioPicture } from './ScenarioPicture'
import type { Meta, StoryObj } from '@storybook/react-vite'

const meta = {
  title: 'Salon/Aperçu de la carte',
  component: ScenarioPicture,
  args: { preview: null, emblem: true },
} satisfies Meta<typeof ScenarioPicture>

export default meta

type Story = StoryObj<typeof meta>

const checkDescription: Story['play'] = async ({
  args: { description = '' },
  canvas,
}) => {
  await expect(canvas.getByRole('img', { name: description })).toBeVisible()
}

const checkDecorativeEmblem: Story['play'] = async ({ canvas }) => {
  await expect(canvas.getByAltText('')).toBeVisible()
  await expect(canvas.queryByRole('img')).not.toBeInTheDocument()
}

export const ApercuNomme: Story = {
  args: {
    preview: {
      status: 'ready',
      source: '/web/h3-theme/lobby/castle.webp',
    },
    description: 'Un château au bord de la rivière',
    emblem: false,
  },
  play: checkDescription,
}

export const ApercuIndisponible: Story = {
  args: {
    preview: { status: 'missing' },
    description: 'Aperçu indisponible',
    emblem: false,
  },
  play: checkDescription,
}

export const EmblemeDecoratif: Story = { play: checkDecorativeEmblem }
