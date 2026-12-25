import { campaignOrders, windowOrders } from './engine/game-orders.mjs'
import type { CampaignScreenData } from './engine/campaign-setup-schema.mjs'
import type { SendOrder } from './engine/order-codes.mjs'
import type { StateSource, StateStore } from './engine/state-store.mjs'

export type CampaignStage = 'introduction' | 'loading' | 'preparation'

export interface CampaignSetupState {
  readonly stage: CampaignStage
  readonly screen: CampaignScreenData
  readonly starting: boolean
  readonly requested: number | null
}

export interface CampaignSetupActions {
  readonly leave: () => void
  readonly skipIntroduction: () => void
  readonly chooseChapter: (chapterId: number) => void
  readonly chooseBonus: (bonusId: number) => void
  readonly chooseDifficulty: (level: number) => void
  readonly start: () => void
}

export interface CampaignSetupServices {
  readonly state: StateSource<CampaignSetupState>
  readonly actions: CampaignSetupActions
}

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
