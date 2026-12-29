import type { SendOrder } from './engine/order-codes.mjs'
import type {
  MobileEngineState,
  MobileStateGate,
} from './mobile-engine-events.types.mjs'
import type { createHeroMoveWait } from './screen-orders.mjs'

export interface MobileTransitionState extends MobileEngineState {
  readonly activeStack?: number
  readonly tacticsMode?: boolean
  readonly spellTargeting?: boolean
  readonly spellbook?: { readonly inCombat?: boolean } | null
  readonly creatureUnit?: { readonly inCombat?: boolean } | null
  readonly turn?: boolean
  readonly heroId?: number
  readonly hasPath?: boolean
  readonly heroName?: string
  readonly heroes?: readonly unknown[]
}

export type UpdateMobileState = (
  next: MobileTransitionState,
  refresh?: boolean,
) => void

export interface MobileStateUpdateOptions {
  readonly current: () => MobileTransitionState
  readonly accept: (state: MobileTransitionState) => void
  readonly hold: MobileStateGate
  readonly endBattleSession: () => void
  readonly settleRecruitment: (state: MobileTransitionState) => void
  readonly heroMove: Pick<ReturnType<typeof createHeroMoveWait>, 'settle'>
  readonly clearSelection: () => void
  readonly clearBattleMove: () => void
  readonly command: SendOrder
  readonly refreshBattleOrders: () => void
  readonly publish: (state: MobileTransitionState) => void
  readonly updateShell: () => void
  readonly restoreArmyAfterDetail: () => void
  readonly currentSheet: () => string
  readonly enterScreen: () => void
  readonly followActor: () => void
  readonly syncScene: () => void
  readonly updateViews: () => void
  readonly finish: (changedTurn: boolean, refresh: boolean) => void
}
