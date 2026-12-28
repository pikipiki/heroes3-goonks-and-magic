import { useState } from 'react'
import { MAP_SPEEDS } from '../../../browser/map-settings.mjs'
import { MenuSelect } from '../../../components/menu/MenuSelect/MenuSelect'
import { ToggleSetting } from '../../../components/menu/ToggleSetting/ToggleSetting'
import { useTranslation } from '../../../hooks/useTranslation'
import { Stack, Typography } from '../../../components/material/components.mjs'
import { enemyMovementHelp, movementHealth } from '../../../utils/gameMenuTexts'
import type { ReactNode } from 'react'
import type { MapSettingsContainerProps } from './MapSettingsContainer.types'

export function MapSettingsContainer({
  movement,
  preferences,
  pictures,
  actions,
}: MapSettingsContainerProps): ReactNode {
  const translate = useTranslation()
  const [heldTime, holdTime] = useState<number | null>(null)
  const { moveTime, hideEnemyMoves, ready } = movement

  function changeSpeed(value: string): void {
    const chosen = Number(value)

    holdTime(chosen)
    actions.changeMovement({ moveTime: chosen })
  }

  return (
    <Stack
      component="section"
      spacing={1}
      useFlexGap
      className="map-movement-settings ui-form-section"
    >
      <Typography component="h3" variant="h3">
        {translate('mapSettings.title')}
      </Typography>
      <ToggleSetting
        label={translate('mapSettings.oneClick')}
        help={translate('mapSettings.oneClickHelp')}
        picture={pictures.mapMovement}
        checked={preferences.mapOneClick}
        onChange={(mapOneClick) => actions.changePreferences({ mapOneClick })}
      />
      <MenuSelect
        className="map-speed-label"
        label={translate('mapSettings.speed')}
        choices={MAP_SPEEDS.map((speed) => ({
          value: String(speed),
          label: translate(`mapSettings.speed.${speed}`),
        }))}
        value={String(heldTime ?? moveTime)}
        disabled={!ready}
        onEnter={() => holdTime((held) => held ?? moveTime)}
        onLeave={() => holdTime(null)}
        onChange={changeSpeed}
      />
      <Typography component="p" variant="body2">
        {translate('mapSettings.speedHelp')}
      </Typography>
      <ToggleSetting
        label={translate('mapSettings.hideEnemy')}
        help={translate(enemyMovementHelp(movement))}
        picture={pictures.enemyMovement}
        checked={hideEnemyMoves}
        disabled={!ready}
        onChange={(isHidden) =>
          actions.changeMovement({ hideEnemyMoves: isHidden })
        }
      />
      <Typography
        component="p"
        variant="body2"
        className="map-settings-health"
        role="status"
      >
        {translate(movementHealth(movement))}
      </Typography>
    </Stack>
  )
}
