import type {
  DrawRadar,
  ThievesGuildActions,
  ThievesGuildScreenState,
} from '../../../browser/thieves-guild-view.mjs'

export interface KingdomRadarContainerProps {
  readonly screen: ThievesGuildScreenState
  readonly actions: ThievesGuildActions
  readonly drawRadar: DrawRadar
}
