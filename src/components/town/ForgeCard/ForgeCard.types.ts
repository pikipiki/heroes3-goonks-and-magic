import type { StatGridProps } from '../../layout/StatGrid/StatGrid.types'

export interface ForgeCardProps {
  readonly machine: string
  readonly notes: readonly string[]
  readonly statsTitle: string
  readonly stats: StatGridProps['stats']
  readonly goldLabel: string
  readonly price: string
  readonly refusal: string
}
