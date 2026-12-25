import type { MenuAlerts } from '../../../browser/game-menu-state.types.mjs'

export interface TurnAlertsContainerProps {
  readonly alerts: MenuAlerts
  readonly onToggle: () => void
}
