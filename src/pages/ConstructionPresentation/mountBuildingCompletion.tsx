import { BuildingCompletedNotice } from '../../components/town/BuildingCompletedNotice/BuildingCompletedNotice'
import { TownBuildingDock } from '../../components/town/TownBuildingDock/TownBuildingDock'
import { renderScreen } from '../../providers/material/runtime.mjs'

import type { BuildingCompletedNoticeProps } from '../../components/town/BuildingCompletedNotice/BuildingCompletedNotice.types'
import type { TownBuildingDockProps } from '../../components/town/TownBuildingDock/TownBuildingDock.types'

export function showBuildingCompletion(
  host: Element,
  props: BuildingCompletedNoticeProps,
): void {
  renderScreen(host, <BuildingCompletedNotice {...props} />)
}

export function showTownBuildingDock(
  host: Element,
  props: TownBuildingDockProps,
): void {
  renderScreen(host, <TownBuildingDock {...props} />)
}
