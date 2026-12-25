import { expect, fn } from 'storybook/test'
import { QuantityStepper } from './QuantityStepper'
import type { Meta, StoryObj } from '@storybook/react-vite'

const meta = {
  title: 'Recrutement/Quantité',
  component: QuantityStepper,
  args: {
    quantity: { shown: '2', amount: 2, maximum: 12, blocked: false },
    label: 'Quantité à recruter',
    lessLabel: 'Diminuer la quantité',
    moreLabel: 'Augmenter la quantité',
    maxLabel: 'Max',
    onChange: fn(),
    onType: fn(),
    onLeave: fn(),
  },
} satisfies Meta<typeof QuantityStepper>

export default meta

type Story = StoryObj<typeof meta>

const changeQuantity: Story['play'] = async ({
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
  await expect(onChange).toHaveBeenNthCalledWith(3, 12)
}

const findBlocked: Story['play'] = async ({ args: { label }, canvas }) => {
  await expect(canvas.getByRole('spinbutton', { name: label })).toBeDisabled()
}

export const Reglable: Story = { play: changeQuantity }

export const Bloquee: Story = {
  args: { quantity: { shown: '0', amount: 0, maximum: 0, blocked: true } },
  play: findBlocked,
}
