import type { HallQuantityView } from '../../../utils/recruitmentHallView.types'

export interface QuantityStepperProps {
  readonly quantity: HallQuantityView
  readonly label: string
  readonly lessLabel: string
  readonly moreLabel: string
  readonly maxLabel: string
  readonly onChange: (amount: number) => void
  readonly onType: (typed: string) => void
  readonly onLeave: () => void
}
