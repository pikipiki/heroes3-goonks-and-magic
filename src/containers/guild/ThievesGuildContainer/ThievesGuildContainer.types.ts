import type { ThievesGuildServices } from '../../../browser/thieves-guild-view.mjs'

export type ThievesGuildContainerProps = Pick<
  ThievesGuildServices,
  'actions' | 'drawRadar' | 'state'
>

export type GuildSectionProps = Pick<
  ThievesGuildServices,
  'actions' | 'drawRadar'
> & {
  readonly screen: ReturnType<ThievesGuildServices['state']['read']>
}
