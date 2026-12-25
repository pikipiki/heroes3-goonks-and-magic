import type { LoanChoice } from '../../../utils/loanBankView.types'

export interface LoanFormProps {
  readonly resourceLabel: string
  readonly amountLabel: string
  readonly submitLabel: string
  readonly choices: readonly LoanChoice[]
  readonly resource: string
  readonly amount: string
  readonly limit: number
  readonly repayment: string
  readonly disabled: boolean
  readonly onResource: (resource: string) => void
  readonly onAmount: (amount: string) => void
  readonly onSubmit: () => void
}
