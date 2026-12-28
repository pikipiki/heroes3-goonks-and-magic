import { BonusChoices } from '../../../components/campaign/BonusChoices/BonusChoices'
import { DifficultyChoice } from '../../../components/campaign/DifficultyChoice/DifficultyChoice'
import { SelectField } from '../../../components/setup/SelectField/SelectField'
import { useLanguage } from '../../../hooks/useLanguage'
import { useTranslation } from '../../../hooks/useTranslation'
import { Box, Typography } from '../../../components/material/components.mjs'
import { campaignSetupView } from '../../../utils/campaignSetupView'
import type { ReactNode } from 'react'
import type { CampaignPreparationContainerProps } from './CampaignPreparationContainer.types'

export function CampaignPreparationContainer({
  campaign,
  actions,
}: CampaignPreparationContainerProps): ReactNode {
  const language = useLanguage()
  const translate = useTranslation()
  const view = campaignSetupView(campaign, { language, translate })
  const { scenarioName } = campaign
  const chapterLabel = translate('campaign.scenario')

  return (
    <Box className="campaign-body ui-screen-content">
      <Box className="campaign-regions">
        <Box
          component="canvas"
          className="campaign-map"
          aria-label={translate('campaign.regions')}
        />
      </Box>
      <Box className="campaign-scroll">
        <Box component="label">
          {chapterLabel}
          <SelectField
            label={chapterLabel}
            value={String(campaign.selected)}
            choices={view.chapters}
            onChange={(chosen) => actions.chooseChapter(Number(chosen))}
          />
        </Box>
        <Typography component="h2" variant="h2">
          {scenarioName && (
            <Box component="bdi" translate="no">
              {scenarioName}
            </Box>
          )}
        </Typography>
        <Typography
          component="p"
          variant="body2"
          className="campaign-description"
        >
          {view.description}
        </Typography>
        <Typography component="h2" variant="h2">
          {translate('campaign.bonus')}
        </Typography>
        <Typography
          component="p"
          variant="body2"
          className="campaign-bonus-help"
        >
          {view.bonusHelp}
        </Typography>
        <BonusChoices
          choices={view.bonuses}
          chosen={campaign.bonus}
          onChoose={actions.chooseBonus}
        />
        <DifficultyChoice
          label={translate('difficulty.title')}
          value={String(campaign.difficulty)}
          choices={view.levels}
          fixedLevel={view.fixedLevel}
          onChange={(chosen) => actions.chooseDifficulty(Number(chosen))}
        />
      </Box>
    </Box>
  )
}
