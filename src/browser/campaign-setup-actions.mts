import { campaignOrders, windowOrders } from './engine/game-orders.mjs'
import type { SendOrder } from './engine/order-codes.mjs'
import type { StateStore } from './engine/state-store.types.mjs'
import type {
  CampaignSetupActions,
  CampaignSetupState,
} from './campaign-setup-actions.types.mjs'

export function createActions(
  state: StateStore<CampaignSetupState>,
  send: SendOrder,
): CampaignSetupActions {
  function leave(): void {
    windowOrders.cancel(send)
  }

  function skipIntroduction(): void {
    campaignOrders.skipScene(send)
  }

  function chooseChapter(chapterId: number): void {
    campaignOrders.chooseScenario(send, chapterId)
    state.publish({ ...state.read(), requested: chapterId })
  }

  function chooseBonus(bonusId: number): void {
    campaignOrders.chooseBonus(send, bonusId)
  }

  function chooseDifficulty(level: number): void {
    campaignOrders.setDifficulty(send, level)
  }

  function start(): void {
    state.publish({ ...state.read(), starting: true })
    campaignOrders.start(send)
  }

  return {
    leave,
    skipIntroduction,
    chooseChapter,
    chooseBonus,
    chooseDifficulty,
    start,
  }
}
