import { MenuSelect } from '../../../components/menu/MenuSelect/MenuSelect'
import { ToggleSetting } from '../../../components/menu/ToggleSetting/ToggleSetting'
import { useTranslation } from '../../../hooks/useTranslation'
import { Stack, Typography } from '../../../components/material/components.mjs'
import type { ReactNode } from 'react'
import type { BattleSettingsContainerProps } from './BattleSettingsContainer.types'

const VERTICAL = 'vertical'
const CLASSIC = 'classic'

export function BattleSettingsContainer({
  preferences,
  pictures,
  onChange,
}: BattleSettingsContainerProps): ReactNode {
  const translate = useTranslation()

  return (
    <Stack
      component="section"
      spacing={1}
      useFlexGap
      className="battle-view-setting ui-form-section"
    >
      <Typography component="h3" variant="h3">
        {translate('battleSettings.movement')}
      </Typography>
      <ToggleSetting
        label={translate('battleSettings.oneClick')}
        help={translate('battleSettings.oneClickHelp')}
        picture={pictures.battleMovement}
        checked={preferences.battleOneClick}
        onChange={(battleOneClick) => onChange({ battleOneClick })}
      />
      <Typography component="h3" variant="h3">
        {translate('battleSettings.spells')}
      </Typography>
      <ToggleSetting
        label={translate('battleSettings.spellOneClick')}
        help={translate('battleSettings.spellHelp')}
        picture={pictures.spellSelection}
        checked={preferences.spellOneClick}
        onChange={(spellOneClick) => onChange({ spellOneClick })}
      />
      <Typography component="h3" variant="h3">
        {translate('battleSettings.predictions')}
      </Typography>
      <ToggleSetting
        label={translate('battleSettings.losses')}
        help={translate('battleSettings.lossesHelp')}
        checked={preferences.lossEstimates}
        onChange={(lossEstimates) => onChange({ lossEstimates })}
      />
      <Typography component="h3" variant="h3">
        {translate('battleSettings.view')}
      </Typography>
      <MenuSelect
        label={translate('battleSettings.field')}
        choices={[
          { value: CLASSIC, label: translate('battleSettings.classic') },
          { value: VERTICAL, label: translate('battleSettings.vertical') },
        ]}
        value={preferences.battleView}
        onChange={(chosen) =>
          onChange({ battleView: chosen === VERTICAL ? VERTICAL : CLASSIC })
        }
      />
      <Typography component="p" variant="body2">
        {translate('battleSettings.viewHelp')}
      </Typography>
    </Stack>
  )
}
