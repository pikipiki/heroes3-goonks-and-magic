import { expect } from 'storybook/test'
import { HeroIcon } from './HeroIcon'
import type { Meta, StoryObj } from '@storybook/react-vite'

const meta = {
  title: 'Images/Icône de héros',
  component: HeroIcon,
  args: { icon: 4, label: 'Orrin' },
} satisfies Meta<typeof HeroIcon>

export default meta

type Story = StoryObj<typeof meta>

const findIcon: Story['play'] = async ({ args: { label }, canvas }) => {
  await expect(canvas.getByRole('img', { name: label })).toBeInTheDocument()
}

const findNoIcon: Story['play'] = async ({ canvas }) => {
  await expect(canvas.queryByRole('img')).not.toBeInTheDocument()
}

export const Connue: Story = { play: findIcon }

export const Inconnue: Story = {
  args: { icon: undefined },
  play: findNoIcon,
}
