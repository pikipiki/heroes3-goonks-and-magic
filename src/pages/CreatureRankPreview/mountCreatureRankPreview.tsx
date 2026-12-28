import { CreatureRankDetails } from '../../components/creature/CreatureRankDetails/CreatureRankDetails'
import { CreatureRankPreviewContainer } from '../../containers/creature/CreatureRankPreviewContainer/CreatureRankPreviewContainer'
import { renderScreen } from '../../providers/material/runtime.mjs'

import type { CreatureRankDetailsProps } from '../../components/creature/CreatureRankDetails/CreatureRankDetails.types'
import type { CreatureRankPreviewContainerProps } from '../../containers/creature/CreatureRankPreviewContainer/CreatureRankPreviewContainer.types'

export function showCreatureRankDetails(
  host: Element,
  props: CreatureRankDetailsProps,
): void {
  renderScreen(host, <CreatureRankDetails {...props} />)
}

export function showCreatureRankPreview(
  host: Element,
  props: CreatureRankPreviewContainerProps,
): void {
  renderScreen(host, <CreatureRankPreviewContainer {...props} />)
}
