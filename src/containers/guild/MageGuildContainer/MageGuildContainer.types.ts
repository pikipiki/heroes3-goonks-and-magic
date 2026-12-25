import type { MageGuildServices } from '../../../browser/mage-guild.mjs'

export type MageGuildContainerProps = Omit<MageGuildServices, 'send'>
