import type { SendOrder } from './engine/order-codes.mjs'
import type {
  MobileEngineState,
  MobileStateGate,
} from './mobile-engine-events.types.mjs'
import type { createHeroMoveWait } from './screen-orders.mjs'

export type UpdateMobileState = (
  next: MobileEngineState,
  refresh?: boolean,
) => void

export interface MobileStateUpdateOptions {
  readonly current: () => MobileEngineState
  readonly accept: (state: MobileEngineState) => void
  readonly hold: MobileStateGate
  readonly endBattleSession: () => void
  readonly settleRecruitment: (state: MobileEngineState) => void
  readonly heroMove: Pick<ReturnType<typeof createHeroMoveWait>, 'settle'>
  readonly clearSelection: () => void
  readonly clearBattleMove: () => void
  readonly command: SendOrder
  readonly refreshBattleOrders: () => void
  readonly publish: (state: MobileEngineState) => void
  readonly updateShell: () => void
  readonly restoreArmyAfterDetail: () => void
  readonly currentSheet: () => string
  readonly enterScreen: () => void
  readonly followActor: () => void
  readonly syncScene: () => void
  readonly updateViews: () => void
  readonly finish: (changedTurn: boolean, refresh: boolean) => void
}
