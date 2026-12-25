import { expect } from 'storybook/test'
import { SetupPanel } from './SetupPanel'
import type { Meta, StoryObj } from '@storybook/react-vite'

const meta = {
  title: 'Préparation/Panneau',
  component: SetupPanel,
  args: {
    title: 'Partie sauvegardée',
    children: 'Le col du dragon',
  },
} satisfies Meta<typeof SetupPanel>

export default meta

type Story = StoryObj<typeof meta>

const findTitle: Story['play'] = async ({ args: { title }, canvas }) => {
  await expect(canvas.getByRole('heading', { name: title })).toBeVisible()
}

export const Ouvert: Story = { play: findTitle }
