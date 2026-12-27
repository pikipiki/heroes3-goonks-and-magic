import { BuildingCompletedNotice } from '../../components/town/BuildingCompletedNotice/BuildingCompletedNotice'
import { renderScreen } from '../../ui/runtime.mjs'

import type { BuildingCompletedNoticeProps } from '../../components/town/BuildingCompletedNotice/BuildingCompletedNotice.types'

export function showBuildingCompletion(
  host: Element,
  props: BuildingCompletedNoticeProps,
): void {
  renderScreen(host, <BuildingCompletedNotice {...props} />)
}
