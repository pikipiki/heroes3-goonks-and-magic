import type { ReactNode } from 'react'
import type { FortTroopView } from '../../../utils/hillFortView.types'

export interface HillFortTroopProps {
  readonly troop: FortTroopView
  readonly price: ReactNode
  readonly onToggle: () => void
}
