import type { MithrilPricesView } from '../../../utils/mithrilView.types'

export interface MithrilPricesProps {
  readonly prices: MithrilPricesView
  readonly isOpen: boolean
  readonly onToggle: () => void
}
