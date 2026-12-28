import { Button } from '../../../components/material/components.mjs'

import type { ReactNode } from 'react'
import type { TownBuildingTileProps } from './TownBuildingTile.types'

export function TownBuildingTile({
  buildingId,
  name,
  summary,
  artwork,
  caption,
  onSelect,
}: TownBuildingTileProps): ReactNode {
  return (
    <Button
      type="button"
      variant="outlined"
      className="building-tile"
      data-building-id={buildingId}
      onClick={() => onSelect?.(buildingId)}
    >
      {artwork}
      <strong>{name}</strong>
      <span className="building-summary">{summary}</span>
      {caption}
    </Button>
  )
}
