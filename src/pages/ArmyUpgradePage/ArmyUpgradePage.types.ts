import type { StateSource } from '../../browser/engine/state-store.types.mjs'
import type { ResourcePrice } from '../../browser/resource-prices.types.mjs'
import type { CreaturePortraitArtwork } from '../../components/creature/CreaturePortrait/CreaturePortrait.types'

export interface ArmyUpgradeRow {
  readonly key: string
  readonly fromName: string
  readonly name: string
  readonly count: number
  readonly portrait: CreaturePortraitArtwork | undefined
}

export interface ArmyUpgradeViewState {
  readonly rows: readonly ArmyUpgradeRow[]
  readonly prices: readonly ResourcePrice[]
  readonly status: string
  readonly unavailable: boolean
  readonly pending: boolean
  readonly canConfirm: boolean
}

export interface ArmyUpgradeActions {
  readonly confirm: () => void
  readonly close: () => void
}

export interface ArmyUpgradePageProps {
  readonly state: StateSource<ArmyUpgradeViewState>
  readonly actions: ArmyUpgradeActions
  readonly paintCanvas: (canvas: HTMLCanvasElement) => void
}

export interface ArmyUpgradeOfferProps {
  readonly offer: ArmyUpgradeRow
  readonly paintCanvas: ArmyUpgradePageProps['paintCanvas']
}
