import { Box, Paper, Typography } from '../../ui/components.mjs'
import { BuildingCompletedNotice } from '../../components/town/BuildingCompletedNotice/BuildingCompletedNotice'
import { TownBuildingDetail } from '../../components/town/TownBuildingDetail/TownBuildingDetail'
import { TownBuildingList } from '../../components/town/TownBuildingList/TownBuildingList'
import TownBuildingPrice from '../../components/town/TownBuildingPrice/TownBuildingPrice'
import { TownBuildingProject } from '../../components/town/TownBuildingProject/TownBuildingProject'
import { renderScreen } from '../../ui/runtime.mjs'

import type { ReactElement } from 'react'
import type { TownBuildingSideInfo } from './TownBuildingPresentation.types'
import type { TownBuildingDetailProps } from '../../components/town/TownBuildingDetail/TownBuildingDetail.types'
import type { TownBuildingListProps } from '../../components/town/TownBuildingList/TownBuildingList.types'
import type { TownBuildingProjectProps } from '../../components/town/TownBuildingProject/TownBuildingProject.types'

export function showTownBuildingList(
  host: Element,
  props: TownBuildingListProps,
): void {
  renderScreen(host, <TownBuildingList {...props} />)
}

function buildingSide({
  availability,
  dockCost,
  price,
  completion,
}: TownBuildingSideInfo): ReactElement {
  return (
    <Paper
      component="article"
      variant="outlined"
      className="building-side-info"
      data-dock-cost={String(dockCost)}
    >
      <Typography
        component="p"
        variant="body2"
        className="building-availability"
      >
        {availability}
      </Typography>
      {price !== null && <TownBuildingPrice {...price} />}
      {completion !== null && (
        <div>
          <BuildingCompletedNotice {...completion} />
        </div>
      )}
    </Paper>
  )
}

export function showTownBuildingContent(
  host: Element,
  project: TownBuildingProjectProps | null,
  side: TownBuildingSideInfo,
): void {
  renderScreen(
    host,
    <>
      <Box className="building-content">
        {project !== null && <TownBuildingProject {...project} />}
        <Paper
          component="article"
          variant="outlined"
          className="building-detail"
        />
      </Box>
      {buildingSide(side)}
    </>,
  )
}

export function showTownBuildingDetail(
  host: Element,
  props: TownBuildingDetailProps,
): void {
  renderScreen(host, <TownBuildingDetail {...props} />)
}
