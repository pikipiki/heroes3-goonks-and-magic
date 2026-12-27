import { Paper } from '../../ui/components.mjs'
import { TownBuildingDetail } from '../../components/town/TownBuildingDetail/TownBuildingDetail'
import { TownBuildingList } from '../../components/town/TownBuildingList/TownBuildingList'
import { TownBuildingProject } from '../../components/town/TownBuildingProject/TownBuildingProject'
import { renderScreen } from '../../ui/runtime.mjs'

import type { TownBuildingDetailProps } from '../../components/town/TownBuildingDetail/TownBuildingDetail.types'
import type { TownBuildingListProps } from '../../components/town/TownBuildingList/TownBuildingList.types'
import type { TownBuildingProjectProps } from '../../components/town/TownBuildingProject/TownBuildingProject.types'

export function showTownBuildingList(
  host: Element,
  props: TownBuildingListProps,
): void {
  renderScreen(host, <TownBuildingList {...props} />)
}

export function showTownBuildingContent(
  host: Element,
  project: TownBuildingProjectProps | null,
): void {
  renderScreen(
    host,
    <>
      {project !== null && <TownBuildingProject {...project} />}
      <Paper
        component="article"
        variant="outlined"
        className="building-detail"
      />
    </>,
  )
}

export function showTownBuildingDetail(
  host: Element,
  props: TownBuildingDetailProps,
): void {
  renderScreen(host, <TownBuildingDetail {...props} />)
}
