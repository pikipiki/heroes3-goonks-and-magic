import { OnlineLobbyNotice } from '../../components/online/OnlineLobbyNotice/OnlineLobbyNotice'
import { renderScreen } from '../../providers/material/runtime.mjs'

import type { OnlineLobbyNoticeProps } from '../../components/online/OnlineLobbyNotice/OnlineLobbyNotice.types'

export function showOnlineLobbyNotice(
  host: Element,
  notice: OnlineLobbyNoticeProps,
): void {
  renderScreen(host, <OnlineLobbyNotice {...notice} />)
}
