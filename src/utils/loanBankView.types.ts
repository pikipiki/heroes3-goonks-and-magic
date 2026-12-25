export interface LoanDraft {
  readonly resource: string
  readonly amount: string
}

export interface LoanChoice {
  readonly value: string
  readonly label: string
}

export interface LoanView {
  readonly debt: string
  readonly choices: readonly LoanChoice[]
  readonly resource: string
  readonly limit: number
  readonly repayment: string
}
