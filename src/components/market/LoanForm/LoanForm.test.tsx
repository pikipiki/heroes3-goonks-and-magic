import { render, screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { LoanForm } from './LoanForm'
import type { LoanFormProps } from './LoanForm.types'

const PROPS: LoanFormProps = {
  resourceLabel: 'Resource',
  amountLabel: 'Amount',
  submitLabel: 'Borrow',
  choices: [
    { value: '0', label: 'Wood' },
    { value: '6', label: 'Gold' },
  ],
  resource: '0',
  amount: '1',
  limit: 25,
  repayment: 'Total repayment 1',
  disabled: false,
  onResource: vi.fn(),
  onAmount: vi.fn(),
  onSubmit: vi.fn(),
}

it('chooses a resource and an amount, then borrows', async () => {
  const user = userEvent.setup()

  render(<LoanForm {...PROPS} />)
  await user.click(screen.getByRole('combobox', { name: 'Resource' }))
  await user.click(await screen.findByRole('option', { name: 'Gold' }))
  await user.type(screen.getByRole('spinbutton', { name: 'Amount' }), '2')
  await user.click(screen.getByRole('button', { name: 'Borrow' }))

  expect(PROPS.onResource).toHaveBeenCalledExactlyOnceWith('6')
  expect(PROPS.onAmount).toHaveBeenCalledExactlyOnceWith('12')
  expect(PROPS.onSubmit).toHaveBeenCalledOnce()
  expect(screen.getByText('Total repayment 1')).toBeInTheDocument()
})

it('sends nothing with the keyboard while the loan is refused', async () => {
  const user = userEvent.setup()
  const onSubmit = vi.fn()

  render(<LoanForm {...PROPS} disabled onSubmit={onSubmit} />)
  await user.type(screen.getByRole('spinbutton', { name: 'Amount' }), '{Enter}')

  expect(screen.getByRole('button', { name: 'Borrow' })).toBeDisabled()
  expect(onSubmit).not.toHaveBeenCalled()
})
