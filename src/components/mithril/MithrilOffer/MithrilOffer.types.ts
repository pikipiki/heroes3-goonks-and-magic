import type { MithrilOfferView } from '../../../utils/mithrilView.types'

export interface MithrilOfferProps {
  readonly view: MithrilOfferView
  readonly terrainLabel: string
  readonly onSelectTerrain: (terrain: string) => void
  readonly onPurchase: () => void
}
