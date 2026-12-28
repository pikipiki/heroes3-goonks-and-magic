import { Box, Button } from '../../../components/material/components.mjs'
import { TownBuildingAction } from '../TownBuildingAction/TownBuildingAction'
import { TownBuildingCost } from '../TownBuildingCost/TownBuildingCost'

import type { ReactNode } from 'react'
import type {
  TownBuildingDockAction,
  TownBuildingDockProps,
} from './TownBuildingDock.types'

function primaryAction(action: TownBuildingDockAction | undefined): ReactNode {
  if (!action) {
    return null
  }

  if (action.kind === 'construction') {
    return (
      <TownBuildingAction label={action.label} disabled={action.disabled} />
    )
  }

  return (
    <Button
      type="button"
      variant="contained"
      className="primary"
      data-building-prerequisite={action.buildingId}
    >
      <span>{action.label}</span>
    </Button>
  )
}

export function TownBuildingDock({
  backLabel,
  action,
  cost,
  costLabel,
}: TownBuildingDockProps): ReactNode {
  return (
    <>
      {costLabel && (
        <Box className="building-dock-cost" aria-label={costLabel}>
          <TownBuildingCost rows={cost} />
        </Box>
      )}
      {primaryAction(action)}
      <Button type="button" variant="outlined" data-building-back>
        {backLabel}
      </Button>
    </>
  )
}
