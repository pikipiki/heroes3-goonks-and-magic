import { expect } from 'storybook/test'
import { TitleHeader } from './TitleHeader'
import type { Meta, StoryObj } from '@storybook/react-vite'

const meta = {
  title: 'Mise en page/En-tête sans fermeture',
  component: TitleHeader,
  args: { title: 'Victoire', titleId: 'result-title' },
} satisfies Meta<typeof TitleHeader>

export default meta

type Story = StoryObj<typeof meta>

const findTitle: Story['play'] = async ({ args: { title }, canvas }) => {
  await expect(canvas.getByRole('heading', { name: title })).toBeVisible()
}

export const Titre: Story = { play: findTitle }
