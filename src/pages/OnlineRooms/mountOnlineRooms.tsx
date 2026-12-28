import { OnlineMatchFooter } from '../../components/online/OnlineMatchFooter/OnlineMatchFooter'
import { OnlineMatchRoster } from '../../components/online/OnlineMatchRoster/OnlineMatchRoster'
import { OnlineInviteCandidates } from '../../components/online/OnlineInviteCandidates/OnlineInviteCandidates'
import {
  OnlineRoomAction,
  OnlineRoomEntry,
} from '../../components/online/OnlineRoomEntry/OnlineRoomEntry'
import { Box, InputBase } from '../../components/material/components.mjs'
import { renderScreen } from '../../providers/material/runtime.mjs'

import type { ReactElement } from 'react'
import type { OnlineMatchFooterProps } from '../../components/online/OnlineMatchFooter/OnlineMatchFooter.types'
import type { OnlineMatchRosterProps } from '../../components/online/OnlineMatchRoster/OnlineMatchRoster.types'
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

function searchField(label: string, playerSearch: boolean): ReactElement {
  const inputProps = playerSearch
    ? { 'data-online-player-search': true, autoComplete: 'off' }
    : { 'data-online-scenario-search': true }

  return (
    <Box component="label">
      {label}
      <InputBase
        className="ui-native-input-root"
        type="search"
        disableInjectingGlobalStyles
        inputProps={{ ...inputProps, 'data-mui-field': 'text' }}
      />
    </Box>
  )
}

export function showOnlineInviteSearch(host: Element, label: string): void {
  renderScreen(
    host,
    <Box component="section">
      {searchField(label, true)}
      <Box className="online-list" data-online-players />
    </Box>,
  )
}

export function showOnlineScenarioSearch(host: Element, label: string): void {
  renderScreen(
    host,
    <>
      {searchField(label, false)}
      <Box className="online-list" data-online-scenarios />
    </>,
  )
}

export function showOnlineMatchBody(
  host: Element,
  roster: OnlineMatchRosterProps,
): void {
  renderScreen(
    host,
    <>
      <OnlineMatchRoster {...roster} />
      <Box component="section" data-online-match-configuration />
    </>,
  )
}

export function showOnlineMatchFooter(
  host: Element,
  footer: OnlineMatchFooterProps,
): void {
  renderScreen(host, <OnlineMatchFooter {...footer} />)
}
