import { expect, fn } from 'storybook/test'
import { SetupFooter } from './SetupFooter'
import type { Meta, StoryObj } from '@storybook/react-vite'

const meta = {
  title: 'Préparation/Lancement',
  component: SetupFooter,
  args: {
    status: 'Prêt à jouer',
    startLabel: 'Charger une partie',
    onStart: fn(),
  },
} satisfies Meta<typeof SetupFooter>

export default meta

type Story = StoryObj<typeof meta>

const startGame: Story['play'] = async ({
  args: { startLabel, onStart },
  canvas,
  userEvent,
}) => {
  await userEvent.click(canvas.getByRole('button', { name: startLabel }))

  await expect(onStart).toHaveBeenCalledOnce()
}

const findHeldStart: Story['play'] = async ({
  args: { startLabel },
  canvas,
}) => {
  await expect(canvas.getByRole('button', { name: startLabel })).toBeDisabled()
}

export const Pret: Story = { play: startGame }

export const Attente: Story = {
  args: { status: 'Chargement des scénarios…', startDisabled: true },
  play: findHeldStart,
}
