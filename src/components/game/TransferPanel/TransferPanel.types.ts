import type {
  SetupHeroSide,
  SetupHeroSelection,
  SetupHeroRoute,
  SetupHeroPane,
  SetupHeroQuantity,
} from '../setup-hero.types'

export type TransferPanelProps = {
  left: SetupHeroPane
  right: SetupHeroPane
  selected?: SetupHeroSelection
  route?: SetupHeroRoute
  quantity: SetupHeroQuantity
  onQuantity?: (value: SetupHeroQuantity) => void
  onSelect?: (selection: {
    side: SetupHeroSide
    index: string | number
  }) => void
  onTransfer?: (payload: {
    selection?: SetupHeroSelection | undefined
    route?: SetupHeroRoute | undefined
    quantity: SetupHeroQuantity
    split: boolean
  }) => void
  onTransferAll?: () => void
  split?: boolean
  onSplit?: (split: boolean) => void
  canTransfer?: boolean
  reason?: string
  mode?: 'army' | 'inventory'
}
