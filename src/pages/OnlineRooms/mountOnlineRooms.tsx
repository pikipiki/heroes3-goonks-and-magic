import { OnlineInviteCandidates } from '../../components/online/OnlineInviteCandidates/OnlineInviteCandidates'
import {
  OnlineRoomAction,
  OnlineRoomEntry,
} from '../../components/online/OnlineRoomEntry/OnlineRoomEntry'
import { Box, InputBase } from '../../ui/components.mjs'
import { renderScreen } from '../../ui/runtime.mjs'

import type { OnlineInviteCandidatesProps } from '../../components/online/OnlineInviteCandidates/OnlineInviteCandidates.types'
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

export function showOnlineInviteCandidates(
  host: Element,
  props: OnlineInviteCandidatesProps,
): void {
  renderScreen(host, <OnlineInviteCandidates {...props} />)
}

export function showOnlineInviteSearch(host: Element, label: string): void {
  renderScreen(
    host,
    <Box component="section">
      <Box component="label">
        {label}
        <InputBase
          className="ui-native-input-root"
          type="search"
          disableInjectingGlobalStyles
          inputProps={{
            autoComplete: 'off',
            'data-mui-field': 'text',
            'data-online-player-search': true,
          }}
        />
      </Box>
      <Box className="online-list" data-online-players />
    </Box>,
  )
}
