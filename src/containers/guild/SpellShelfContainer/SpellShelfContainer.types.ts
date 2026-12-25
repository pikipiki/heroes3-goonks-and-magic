import type { MageGuildActions } from '../../../browser/mage-guild.mjs'
import type { GuildShelf } from '../../../utils/mageGuildView.types'

export interface SpellShelfContainerProps {
  readonly shelf: GuildShelf
  readonly level: number
  readonly actions: MageGuildActions
}
