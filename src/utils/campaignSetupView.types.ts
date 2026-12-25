import type { BonusChoice } from '../components/campaign/BonusChoices/BonusChoices.types'
import type { SelectChoice } from '../components/setup/SelectField/SelectField.types'

export interface CampaignSetupView {
  readonly chapters: readonly SelectChoice[]
  readonly description: string
  readonly bonusHelp: string
  readonly bonuses: readonly BonusChoice[]
  readonly levels: readonly SelectChoice[]
  readonly fixedLevel: string | undefined
}
