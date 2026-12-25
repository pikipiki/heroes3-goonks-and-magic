import {
  decodeKey,
  refreshAlerts,
  watchDevice,
  type AlertDevice,
} from './hosted-alerts.mjs'
import { removeLoadingNotice } from './hosted-join-trial.mjs'
import { joinMatch } from './hosted-join.mjs'
import { changeCode, createActivation } from './hosted-lobby-actions.mjs'
import { createLobby } from './hosted-lobby-views.mjs'
import type { HostedLobby } from './hosted-lobby.mjs'
import { mountHostedMatchCreation } from './hosted-match-create.mjs'
import { updateOccupancy } from './hosted-presence.mjs'
import { required } from './required-value.mjs'

export { requestedHostedMatch } from './hosted-seats.mjs'

export interface HostedOptions {
  readonly endpoint?: string | null | undefined
  readonly poolEndpoint?: string | null | undefined
  readonly publicKey?: string | null | undefined
}

function mountCreation(lobby: HostedLobby) {
  const { session, endpoints, modes, french } = lobby
  const { poolEndpoint } = endpoints
  if (!modes.creation || !poolEndpoint) return

  const { panel, button } = modes.creation

  return mountHostedMatchCreation(
    panel,
    button,
    poolEndpoint,
    french,
    (matchId, token, name, players) => {
      session.saved = lobby.seats.remember({
        endpoint: poolEndpoint,
        matchId: required(matchId, 'match identifier'),
        token,
        name,
        players,
      })
      session.created = session.saved
      if (session.view !== 'saved') return

      void refreshAlerts(lobby)
      void updateOccupancy(lobby)
    },
    () => joinMatch(lobby, { remembered: session.created }),
  )
}

function listen(lobby: HostedLobby) {
  const { session, join, actions, deletion } = lobby
  deletion.dialog.addEventListener('cancel', (event) => {
    if (session.pending) event.preventDefault()
  })
  deletion.dialog.addEventListener('close', () => {
    if (actions.remove.isConnected)
      actions.remove.focus({ preventScroll: true })
  })
  for (const type of ['input', 'change'])
    join.input.addEventListener(type, () => changeCode(lobby))
}

function goBack({ session, showMode }: HostedLobby) {
  if (!session.view) return false

  if (!session.pending) showMode(session.view === 'saved' ? 'saved-list' : null)

  return true
}

export function mountHostedTurnNotifications(
  container: Element,
  { endpoint, poolEndpoint, publicKey }: HostedOptions,
  language: () => string,
  onJoining: () => void,
  requested: string | null = null,
) {
  if (!endpoint || !publicKey) return

  const french = language() === 'fr'
  const device: AlertDevice = { key: decodeKey(publicKey), language }
  const lobby = createLobby({
    container,
    endpoints: { endpoint, poolEndpoint },
    french,
    requested,
    onJoining,
  })
  const { session } = lobby
  const create = mountCreation(lobby)
  listen(lobby)
  watchDevice(device)
  const initialView = session.saved ? 'saved' : 'join'
  lobby.showMode(requested ? initialView : null)

  return {
    activate: createActivation(lobby, device, create),
    dispose() {
      session.disposed = true
      removeLoadingNotice(lobby)
      session.presenceWait?.cancel()
      session.background.abort()
    },
    back: () => goBack(lobby),
  }
}
