import type { createActionFeedback, FeedbackState } from './action-feedback.mjs'
import type { SendOrder } from './engine/order-codes.mjs'
import type { MenuLaunch } from './menu-launch.mjs'
import type { createConstructionWait } from './screen-orders.mjs'

export interface MobileOrderState extends FeedbackState {
  readonly mode: string
  readonly armyTownId?: number
}

export interface MobileOrdersOptions {
  readonly current: () => MobileOrderState
  readonly construction: Pick<
    ReturnType<typeof createConstructionWait>,
    'begin'
  >
  readonly forgetBuilding: () => void
  readonly launch: Pick<MenuLaunch, 'begin'>
  readonly feedback: Pick<ReturnType<typeof createActionFeedback>, 'begin'>
  readonly beginTransition: (mode: string) => void
  readonly sendOrder: SendOrder
}
