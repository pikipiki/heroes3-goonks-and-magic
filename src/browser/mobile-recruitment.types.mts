import type { SendOrder } from './engine/order-codes.mjs'
import type { MobileEngineState } from './mobile-engine-events.types.mjs'
import type { Recruit } from './town-presses.mjs'

export interface MobileRecruitmentOptions {
  readonly root: HTMLElement
  readonly amountBox: HTMLElement
  readonly command: SendOrder
  readonly current: () => MobileEngineState
  readonly notify: (message: string) => void
}

export interface MobileRecruitment {
  readonly bindInputs: () => void
  readonly updateAmount: () => void
  readonly getAmount: () => number
  readonly begin: (recruit: Recruit) => void
  readonly forget: () => void
  readonly settle: (state: MobileEngineState) => void
}
