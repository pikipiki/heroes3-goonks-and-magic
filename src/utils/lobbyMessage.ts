import type { MapRequestFailure } from '../browser/lobby-map-request.mjs'
import type { MessageKey } from '../i18n/messages'
import type { LobbyProgress } from './lobbyView.types'

const PROGRESS_MESSAGES: Readonly<
  Record<Exclude<LobbyProgress, 'failed'>, MessageKey>
> = {
  applying: 'setup.applying',
  empty: 'lobby.empty',
  loading: 'setup.loadingScenarios',
  preparing: 'lobby.preparing',
  ready: 'setup.ready',
  selecting: 'setup.selectingScenario',
}

const FAILURE_MESSAGES: Readonly<Record<MapRequestFailure, MessageKey>> = {
  launch: 'randomMap.launchFailed',
  preparation: 'randomMap.preparationFailed',
  slow: 'randomMap.startedTooSlowly',
}

export function lobbyMessage(
  progress: LobbyProgress,
  failure: MapRequestFailure | null,
): MessageKey {
  if (progress === 'failed') {
    return FAILURE_MESSAGES[failure ?? 'preparation']
  }

  return PROGRESS_MESSAGES[progress]
}
