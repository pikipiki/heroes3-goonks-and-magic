export interface BonusChoice {
  readonly id: number
  readonly label: string
}

export interface BonusChoicesProps {
  readonly choices: readonly BonusChoice[]
  readonly chosen: number | undefined
  readonly onChoose: (bonusId: number) => void
}
