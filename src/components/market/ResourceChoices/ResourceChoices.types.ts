import type { MarketTile } from '../../../utils/marketView.types'

export interface ResourceChoicesProps {
  readonly side: 'give' | 'receive'
  readonly title: string
  readonly tiles: readonly MarketTile[]
  readonly attach: (section: HTMLElement) => () => void
  readonly onChoose: (resourceId: number) => void
}
