import { useState } from 'react'
import { Box } from '../../../components/material/components.mjs'
import { updateScreen } from '../../../providers/material/runtime.mjs'
import { SetupDisclosure } from '../../setup/SetupDisclosure/SetupDisclosure'
import { TownBuildingCost } from '../TownBuildingCost/TownBuildingCost'
import { TownBuildingGroupHeading } from '../TownBuildingGroupHeading/TownBuildingGroupHeading'
import { TownBuildingNotice } from '../TownBuildingNotice/TownBuildingNotice'
import { TownBuildingTile } from '../TownBuildingTile/TownBuildingTile'

import type { ReactNode } from 'react'
import type {
  TownBuildingListCard,
  TownBuildingListGroup,
  TownBuildingListProps,
} from './TownBuildingList.types'

function BuildingCard({
  buildingId,
  name,
  summary,
  artworkUrl,
  caption,
  cost,
}: TownBuildingListCard): ReactNode {
  const artwork = artworkUrl ? (
    <img className="building-card-image" src={artworkUrl} alt="" />
  ) : (
    <span className="building-card-image" />
  )
  const captionContent = caption ? (
    <small>{caption}</small>
  ) : (
    <TownBuildingCost rows={cost} />
  )

  return (
    <TownBuildingTile
      buildingId={buildingId}
      name={name}
      summary={summary}
      artwork={artwork}
      caption={captionContent}
    />
  )
}

function BuildingGroup({ label, buildings }: TownBuildingListGroup): ReactNode {
  return (
    <Box component="section" className="building-group">
      <TownBuildingGroupHeading label={label} amount={buildings.length} />
      <Box className="building-cards">
        {buildings.map((building) => (
          <BuildingCard key={building.buildingId} {...building} />
        ))}
      </Box>
    </Box>
  )
}

export function TownBuildingList({
  turnNotice,
  emptyNotice,
  available,
  groups,
  lock,
  onLockChange,
}: TownBuildingListProps): ReactNode {
  const [lockedOpen, setLockedOpen] = useState(lock?.open ?? false)

  function updateLock(expanded: boolean): void {
    updateScreen(() => setLockedOpen(expanded))
    onLockChange(expanded)
  }

  const grouped = groups.map((group) => (
    <BuildingGroup key={group.label} {...group} />
  ))

  return (
    <>
      {turnNotice && <TownBuildingNotice message={turnNotice} />}
      {available && <BuildingGroup {...available} />}
      {lock ? (
        <SetupDisclosure
          className="building-locked"
          open={lockedOpen}
          onToggle={updateLock}
          title={
            <>
              {lock.label} <span className="building-count">{lock.amount}</span>
            </>
          }
        >
          {grouped}
        </SetupDisclosure>
      ) : (
        grouped
      )}
      {emptyNotice && <TownBuildingNotice message={emptyNotice} />}
    </>
  )
}
