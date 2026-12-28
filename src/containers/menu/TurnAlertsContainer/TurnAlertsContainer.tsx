import { MenuButton } from '../../../components/menu/MenuButton/MenuButton'
import { useTranslation } from '../../../hooks/useTranslation'
import { Typography } from '../../../components/material/components.mjs'
import type { ReactNode } from 'react'
import type { TurnAlertsContainerProps } from './TurnAlertsContainer.types'

export function TurnAlertsContainer({
  alerts,
  onToggle,
}: TurnAlertsContainerProps): ReactNode {
  const translate = useTranslation()
  const { supported, enabled, pending } = alerts

  return (
    <>
      <Typography component="h3" variant="h3">
        {translate('alerts.title')}
      </Typography>
      <MenuButton
        name="turn-notifications"
        label={translate(enabled ? 'alerts.on' : 'alerts.off')}
        switchedOn={enabled}
        disabled={!supported || pending}
        onPress={onToggle}
      />
      <Typography component="p" variant="body2">
        {translate('alerts.help')}
      </Typography>
    </>
  )
}
