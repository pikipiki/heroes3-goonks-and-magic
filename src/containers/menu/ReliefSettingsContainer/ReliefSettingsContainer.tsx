import {
  askForTilt,
  hasReliefGraphics,
} from '../../../browser/relief-device.mjs'
import {
  reliefChoiceOf,
  reliefPreferences,
  saveReliefPreferences,
} from '../../../browser/relief-preferences.mjs'
import { Stack, Typography } from '../../../components/material/components.mjs'
import { MenuSelect } from '../../../components/menu/MenuSelect/MenuSelect'
import { MapViewSettingsContainer } from '../MapViewSettingsContainer/MapViewSettingsContainer'
import { useReliefChoice } from '../../../hooks/useReliefChoice'
import { useTranslation } from '../../../hooks/useTranslation'
import type { ReactNode } from 'react'
import type { ReliefChoice } from '../../../browser/relief-preferences.types.mjs'
import type { ReliefSettingsContainerProps } from './ReliefSettingsContainer.types'

const FLAT: ReliefChoice = 'off'
const LIGHT: ReliefChoice = 'light'
const HIGH: ReliefChoice = 'high'

function changeChoice(value: string): void {
  const choice = reliefChoiceOf(value)
  const { places } = reliefPreferences()

  if (choice !== FLAT) {
    void askForTilt()
  }

  saveReliefPreferences({ choice, places })
}

export function ReliefSettingsContainer({
  isSupported = hasReliefGraphics(),
}: ReliefSettingsContainerProps): ReactNode {
  const translate = useTranslation()
  const choice = useReliefChoice()

  return (
    <Stack
      component="section"
      spacing={1}
      useFlexGap
      className="ui-form-section"
    >
      <Typography component="h3" variant="h3">
        {translate('reliefSettings.title')}
      </Typography>
      {isSupported && (
        <MenuSelect
          label={translate('reliefSettings.display')}
          choices={[
            { value: FLAT, label: translate('reliefSettings.off') },
            { value: LIGHT, label: translate('reliefSettings.light') },
            { value: HIGH, label: translate('reliefSettings.high') },
          ]}
          value={choice}
          onChange={changeChoice}
        />
      )}
      {isSupported && choice !== FLAT && <MapViewSettingsContainer />}
      <Typography component="p" variant="body2">
        {translate(
          isSupported ? 'reliefSettings.help' : 'reliefSettings.unsupported',
        )}
      </Typography>
    </Stack>
  )
}
