import type {
  ThievesGuildActions,
  ThievesGuildScreenState,
} from '../../../browser/thieves-guild-view.mjs'

export interface KingdomDetailsContainerProps {
  readonly screen: ThievesGuildScreenState
  readonly actions: ThievesGuildActions
}
