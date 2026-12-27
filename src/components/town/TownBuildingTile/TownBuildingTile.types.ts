import type { ReactNode } from 'react'

export interface TownBuildingTileProps {
  readonly buildingId: number
  readonly name: string
  readonly summary: string
  readonly artwork: ReactNode
  readonly caption: ReactNode
  readonly onSelect?: (buildingId: number) => void
}
