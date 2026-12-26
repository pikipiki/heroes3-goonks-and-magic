import { expect } from 'storybook/test'
import { ScenarioName } from './ScenarioName'
import type { Meta, StoryObj } from '@storybook/react-vite'

const meta = {
  title: 'Salon/Nom de la carte',
  component: ScenarioName,
  args: { name: 'ممر التنين', randomMap: false },
} satisfies Meta<typeof ScenarioName>

export default meta

type Story = StoryObj<typeof meta>

const readName: Story['play'] = async ({ args: { name }, canvas }) => {
  await expect(canvas.getByText(name)).toBeVisible()
}

const checkIsolatedName: Story['play'] = async ({ args: { name }, canvas }) => {
  const title = canvas.getByText(name)

  await expect(title).toBeVisible()
  await expect(title).toHaveAttribute('translate', 'no')
}

export const NomDeLaCarte: Story = { play: checkIsolatedName }

export const CarteAleatoire: Story = {
  args: { name: 'Carte aléatoire', randomMap: true },
  play: readName,
}
