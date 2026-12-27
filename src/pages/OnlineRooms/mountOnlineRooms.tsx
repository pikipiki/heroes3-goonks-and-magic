import {
  OnlineRoomAction,
  OnlineRoomEntry,
} from '../../components/online/OnlineRoomEntry/OnlineRoomEntry'
import { renderScreen } from '../../ui/runtime.mjs'

import type {
  OnlineRoomActionView,
  OnlineRoomEntryProps,
} from '../../components/online/OnlineRoomEntry/OnlineRoomEntry.types'

export function showOnlineRoomEntry(
  host: Element,
  props: OnlineRoomEntryProps,
): void {
  renderScreen(host, <OnlineRoomEntry {...props} />)
}

export function showOnlineRoomAction(
  host: Element,
  props: OnlineRoomActionView,
): void {
  renderScreen(host, <OnlineRoomAction {...props} />)
}
