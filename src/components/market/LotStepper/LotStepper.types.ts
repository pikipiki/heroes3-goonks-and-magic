import type { LotChoice } from '../../../utils/marketView.types'

export interface LotStepperProps {
  readonly choice: LotChoice
  readonly label: string
  readonly lessLabel: string
  readonly moreLabel: string
  readonly maxLabel: string
  readonly onChange: (lots: number) => void
  readonly onType: (typed: string) => void
  readonly onLeave: () => void
}
