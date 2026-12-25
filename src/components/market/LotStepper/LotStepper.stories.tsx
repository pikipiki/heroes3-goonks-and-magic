import { expect, fn } from 'storybook/test'
import { LotStepper } from './LotStepper'
import type { Meta, StoryObj } from '@storybook/react-vite'

const meta = {
  title: 'Marché/Nombre de lots',
  component: LotStepper,
  args: {
    choice: { shown: '2', lots: 2, max: 10, blocked: false },
    label: 'Lots',
    lessLabel: 'Moins de lots',
    moreLabel: 'Plus de lots',
    maxLabel: 'Max',
    onChange: fn(),
    onType: fn(),
    onLeave: fn(),
  },
} satisfies Meta<typeof LotStepper>

export default meta

type Story = StoryObj<typeof meta>

const changeLots: Story['play'] = async ({
  args: { label, lessLabel, maxLabel, moreLabel, onChange },
  canvas,
  userEvent,
}) => {
  await expect(canvas.getByRole('spinbutton', { name: label })).toHaveValue(2)
  await userEvent.click(canvas.getByRole('button', { name: lessLabel }))
  await userEvent.click(canvas.getByRole('button', { name: moreLabel }))
  await userEvent.click(canvas.getByRole('button', { name: maxLabel }))

  await expect(onChange).toHaveBeenNthCalledWith(1, 1)
  await expect(onChange).toHaveBeenNthCalledWith(2, 3)
  await expect(onChange).toHaveBeenNthCalledWith(3, 10)
}

const findBlocked: Story['play'] = async ({ args: { label }, canvas }) => {
  await expect(canvas.getByRole('spinbutton', { name: label })).toBeDisabled()
}

export const Reglable: Story = { play: changeLots }

export const Bloque: Story = {
  args: { choice: { shown: '', lots: 1, max: 0, blocked: true } },
  play: findBlocked,
}
