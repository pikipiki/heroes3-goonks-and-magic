import { fillMessage } from './gameText'
import type {
  CampaignChapter,
  CampaignSetupData,
  StartingBonus,
} from '../browser/engine/campaign-setup-schema.mjs'
import type { BonusChoice } from '../components/campaign/BonusChoices/BonusChoices.types'
import type { SelectChoice } from '../components/setup/SelectField/SelectField.types'
import type { MessageKey } from '../i18n/messages'
import type { CampaignSetupView } from './campaignSetupView.types'
import type { Wording } from './gameText.types'

const UNNAMED_CHAPTER = 'map.'
const HIGHLIGHT_MARKS = /[{}]/gu

const LEVELS: readonly MessageKey[] = [
  'difficulty.easy',
  'campaign.normalLevel',
  'difficulty.hard',
  'difficulty.expert',
  'difficulty.impossible',
]

function progressOf({ completed, available }: CampaignChapter): MessageKey[] {
  if (completed) {
    return ['campaign.completed']
  }

  return available ? [] : ['campaign.locked']
}

function chapterChoice(
  chapter: CampaignChapter,
  { translate }: Wording,
): SelectChoice {
  const { id: chapterId, name, available } = chapter
  const isProperName = Boolean(name) && !name.startsWith(UNNAMED_CHAPTER)

  const title = isProperName
    ? name
    : fillMessage(translate('campaign.scenarioNumber'), chapterId + 1)

  return {
    value: String(chapterId),
    label: [title, ...progressOf(chapter).map(translate)].join(' · '),
    disabled: !available,
    isProperName,
  }
}

function withoutMarks(text: string): string {
  return text.replaceAll(HIGHLIGHT_MARKS, '')
}

function bonusChoice(
  { id: bonusId, description }: StartingBonus,
  { translate }: Wording,
): BonusChoice {
  const unnamed = fillMessage(translate('campaign.bonusNumber'), bonusId + 1)

  return { id: bonusId, label: withoutMarks(description || unnamed) }
}

export function campaignSetupView(
  campaign: CampaignSetupData,
  wording: Wording,
): CampaignSetupView {
  const { translate } = wording
  const { scenarios, bonuses = [], difficulty, chooseDifficulty } = campaign
  const level = translate(LEVELS[difficulty] ?? 'campaign.normalLevel')

  return {
    chapters: scenarios.map((chapter) => chapterChoice(chapter, wording)),
    description: withoutMarks(campaign.scenarioDescription),
    bonusHelp: translate(
      bonuses.length ? 'campaign.bonusHelp' : 'campaign.bonusNone',
    ),
    bonuses: bonuses.map((bonus) => bonusChoice(bonus, wording)),
    levels: LEVELS.map((name, index) => ({
      value: String(index),
      label: translate(name),
    })),
    fixedLevel: chooseDifficulty
      ? undefined
      : fillMessage(translate('campaign.fixedDifficulty'), level),
  }
}
