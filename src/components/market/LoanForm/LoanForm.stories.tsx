import { expect, fn } from 'storybook/test'
import { LoanForm } from './LoanForm'
import type { Meta, StoryObj } from '@storybook/react-vite'

const meta = {
  title: 'Marché/Demande de prêt',
  component: LoanForm,
  args: {
    resourceLabel: 'Ressource',
    amountLabel: 'Montant',
    submitLabel: 'Emprunter',
    choices: [
      { value: '0', label: 'Bois' },
      { value: '6', label: 'Or' },
    ],
    resource: '6',
    amount: '1000',
    limit: 5000,
    repayment: 'Total à rembourser 1 300',
    disabled: false,
    onResource: fn(),
    onAmount: fn(),
    onSubmit: fn(),
  },
} satisfies Meta<typeof LoanForm>

export default meta

type Story = StoryObj<typeof meta>

const borrow: Story['play'] = async ({
  args: { amountLabel, onSubmit, submitLabel },
  canvas,
  userEvent,
}) => {
  await expect(
    canvas.getByRole('spinbutton', { name: amountLabel }),
  ).toHaveValue(1000)
  await userEvent.click(canvas.getByRole('button', { name: submitLabel }))

  await expect(onSubmit).toHaveBeenCalledOnce()
}

const findBlocked: Story['play'] = async ({
  args: { submitLabel },
  canvas,
}) => {
  await expect(canvas.getByRole('button', { name: submitLabel })).toBeDisabled()
}

export const Prete: Story = { play: borrow }

export const Impossible: Story = {
  args: { amount: '9000', repayment: '', disabled: true },
  play: findBlocked,
}
