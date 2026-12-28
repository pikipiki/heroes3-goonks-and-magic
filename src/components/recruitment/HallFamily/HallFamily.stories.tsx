import { expect } from 'storybook/test'
import { Button } from '../../../components/material/components.mjs'
import { HallFamily } from './HallFamily'
import type { Meta, StoryObj } from '@storybook/react-vite'

const meta = {
  title: 'Recrutement/Famille du hall',
  component: HallFamily,
  args: {
    title: 'Niveau 1',
    stock: '12 disponibles',
    children: <Button type="button">Piquier</Button>,
  },
} satisfies Meta<typeof HallFamily>

export default meta

type Story = StoryObj<typeof meta>

const readFamily: Story['play'] = async ({
  args: { title, stock },
  canvas,
}) => {
  await expect(canvas.getByRole('heading', { name: title })).toBeInTheDocument()
  await expect(canvas.getByText(stock)).toBeInTheDocument()
  await expect(canvas.getByRole('button', { name: 'Piquier' })).toBeVisible()
}

export const NiveauEtStock: Story = { play: readFamily }
