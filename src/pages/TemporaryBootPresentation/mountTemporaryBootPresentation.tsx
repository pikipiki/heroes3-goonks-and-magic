import { TemporaryBootStageContainer } from '../../containers/loading/TemporaryBootStageContainer/TemporaryBootStageContainer'
import { TemporaryBootFailure } from '../../components/loading/TemporaryBootFailure/TemporaryBootFailure'
import { renderScreen } from '../../providers/material/runtime.mjs'

import type { TemporaryBootStageContainerProps } from '../../containers/loading/TemporaryBootStageContainer/TemporaryBootStageContainer.types'
import type { TemporaryBootFailureProps } from '../../components/loading/TemporaryBootFailure/TemporaryBootFailure.types'

export function showTemporaryBootStage(
  host: Element,
  props: TemporaryBootStageContainerProps,
): void {
  renderScreen(host, <TemporaryBootStageContainer {...props} />)
}

export function showTemporaryBootFailure(
  host: Element,
  props: TemporaryBootFailureProps,
): void {
  renderScreen(host, <TemporaryBootFailure {...props} />)
}
