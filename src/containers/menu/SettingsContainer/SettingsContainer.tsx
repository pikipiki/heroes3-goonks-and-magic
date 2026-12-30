import { MenuSelect } from '../../../components/menu/MenuSelect/MenuSelect'
import { useLanguage } from '../../../hooks/useLanguage'
import { useTranslation } from '../../../hooks/useTranslation'
import { Stack, Typography } from '../../../components/material/components.mjs'
import { BattleSettingsContainer } from '../BattleSettingsContainer/BattleSettingsContainer'
import { MapSettingsContainer } from '../MapSettingsContainer/MapSettingsContainer'
import { ReliefSettingsContainer } from '../ReliefSettingsContainer/ReliefSettingsContainer'
import { SoundContainer } from '../SoundContainer/SoundContainer'
import { TurnAlertsContainer } from '../TurnAlertsContainer/TurnAlertsContainer'
import type { ReactNode } from 'react'
import type { SettingsContainerProps } from './SettingsContainer.types'

const SECTION_SPACING = 2

export function SettingsContainer({
  screen,
  actions,
  pictures,
}: SettingsContainerProps): ReactNode {
  const translate = useTranslation()
  const language = useLanguage()

  return (
    <Stack spacing={SECTION_SPACING} useFlexGap className="ui-form-stack">
      <MenuSelect
        className="language-setting"
        label={translate('language.title')}
        choices={[
          { value: 'en', label: translate('language.en') },
          { value: 'fr', label: translate('language.fr') },
        ]}
        value={language}
        onChange={actions.changeLanguage}
      />
      <Typography component="p" variant="body2">
        {translate('language.help')}
      </Typography>
      <MapSettingsContainer
        movement={screen.movement}
        preferences={screen.preferences}
        pictures={pictures}
        actions={actions}
      />
      <BattleSettingsContainer
        preferences={screen.preferences}
        pictures={pictures}
        onChange={actions.changePreferences}
      />
      <ReliefSettingsContainer />
      <SoundContainer
        sound={screen.sound}
        game={screen.game}
        onToggle={actions.toggleSound}
      />
      <TurnAlertsContainer
        alerts={screen.alerts}
        onToggle={actions.toggleAlerts}
      />
    </Stack>
  )
}
