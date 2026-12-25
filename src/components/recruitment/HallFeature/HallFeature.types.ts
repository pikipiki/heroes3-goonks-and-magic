import type { ReactNode } from 'react'
import type { StatLine } from '../../../utils/recruitmentHallView.types'

export interface HallFeatureProps {
  readonly name: string
  readonly priceHeading: string
  readonly priceLabel: string
  readonly price: ReactNode
  readonly stats: readonly StatLine[]
}
