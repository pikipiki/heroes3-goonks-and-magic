import type { CampaignScreenData } from './engine/campaign-setup-schema.mjs'
import type { StateSource } from './engine/state-store.types.mjs'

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
