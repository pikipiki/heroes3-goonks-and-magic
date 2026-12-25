import type { OfferView } from '../../../utils/progressionView.types'

export interface ProgressionOffersProps {
  readonly offers: readonly OfferView[]
  readonly paintIcon: (canvas: HTMLCanvasElement | null) => void
  readonly onChoose: (index: number) => void
}
