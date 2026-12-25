import { canJoinHostedMatch } from './hosted-connection.mjs'
import {
  alertSeat,
  inviteCode,
  sameAlertSeat,
  seatCode,
  type HostedLobby,
} from './hosted-lobby.mjs'
import { elementIn } from './hosted-match-form.mjs'
import { presenceText } from './hosted-presence.mjs'
import type { SavedSeat } from './hosted-seats.mjs'
import {
  createUIElement,
  detachUIPanel,
  renderMarkup,
} from './ui/material-components.mjs'

const seatName = ({ translate }: HostedLobby, { name }: SavedSeat) =>
  name || translate('Hosted game', 'Partie dédiée')

function createSeatButton(lobby: HostedLobby, seat: SavedSeat) {
  const button = createUIElement('button')
  button.type = 'button'
  button.dataset.savedId = seat.matchId
  button.dataset.nativeClick = ''
  renderMarkup(button, '<strong></strong><small></small><span></span>')
  elementIn(button, 'strong').textContent = seatName(lobby, seat)
  elementIn(button, 'small').textContent = `#${seat.matchId.slice(0, 6)}`
  elementIn(button, 'span').textContent = presenceText(lobby, seat)

  return button
}

function renderLibrary(lobby: HostedLobby) {
  const { session, library, modes, summaries } = lobby
  const { gameList } = library
  const seats = lobby.seats.list()
  modes.libraryLabel.data =
    modes.libraryTitle + (seats.length ? ` (${seats.length})` : '')
  library.showEmpty(session.view === 'saved-list' && seats.length === 0)
  const key = JSON.stringify(
    seats.map(({ matchId, name, players }) => [
      matchId,
      name,
      players,
      summaries.get(matchId),
    ]),
  )
  if (gameList.dataset.key !== key) {
    gameList.dataset.key = key
    gameList.replaceChildren(
      ...seats.map((seat) => createSeatButton(lobby, seat)),
    )
  }

  for (const button of gameList.querySelectorAll('button'))
    button.disabled = session.pending
}

function removalHelp(lobby: HostedLobby) {
  const { session, summaries, translate } = lobby
  const summary = session.saved && summaries.get(session.saved.matchId)
  if (summary?.isHost === false)
    return translate(
      'Only the creator can delete this game from the server.',
      'Seul le créateur peut supprimer la partie du serveur.',
    )

  return summary && summary.connectedPlayers > 0
    ? translate(
        'Available when all players are disconnected.',
        'Suppression disponible quand tous les joueurs sont déconnectés.',
      )
    : translate(
        'The server checks that no players are connected before deleting.',
        'Le serveur vérifie qu’aucun joueur n’est connecté avant la suppression.',
      )
}

function renderSaved(lobby: HostedLobby) {
  const { session, actions, layout, summaries } = lobby
  const { saved, pending } = session
  if (!saved) detachUIPanel(actions.actions, layout)
  else if (!actions.actions.parentNode) actions.panel.append(actions.actions)

  actions.title.textContent = saved
    ? `${seatName(lobby, saved)} · #${saved.matchId.slice(0, 6)}`
    : ''
  actions.occupancy.textContent = saved ? presenceText(lobby, saved) : ''
  const summary = saved && summaries.get(saved.matchId)
  actions.remove.disabled = pending || summary?.canDelete !== true
  actions.removeHelp.textContent = removalHelp(lobby)
  actions.personalCode.setCode(saved?.token)
  actions.personalCode.button.disabled = pending
  actions.resume.disabled = pending || !canJoinHostedMatch(window.Module)
  actions.forget.disabled = pending
}

function describeAlerts(
  { translate }: HostedLobby,
  enabled: boolean | undefined,
  checking: boolean | undefined,
) {
  if (enabled !== undefined)
    return enabled
      ? translate('On', 'Activées')
      : translate('Off', 'Désactivées')

  return checking
    ? translate('Checking…', 'Vérification…')
    : translate('Unverified', 'Non vérifiées')
}

function renderAlerts(lobby: HostedLobby) {
  const { session, translate } = lobby
  const { button, indicator, help } = lobby.actions.alerts
  const seat = alertSeat(lobby)
  const current = sameAlertSeat(session.alerts, seat)
    ? session.alerts
    : undefined
  const enabled = current?.enabled
  const text = describeAlerts(lobby, enabled, current?.checking)
  const knownState = enabled ? 'on' : 'off'
  indicator.dataset.state = enabled === undefined ? 'unknown' : knownState
  if (indicator.textContent !== text) indicator.textContent = text

  if (enabled === undefined) {
    button.removeAttribute('role')
    button.removeAttribute('aria-checked')
  } else {
    button.setAttribute('role', 'switch')
    button.setAttribute('aria-checked', String(enabled))
  }

  help.textContent = seat.token
    ? translate(
        'Alert status for this seat. Switch on to receive alerts on this device. Switching off stops them on all devices.',
        'État des alertes pour cette place. Active-les sur cet appareil. Les couper les arrête sur tous les appareils.',
      )
    : translate(
        'Join a game or select a saved game to manage turn alerts.',
        'Rejoins une partie ou sélectionne une partie mémorisée pour régler les alertes.',
      )
}

function renderControls(lobby: HostedLobby) {
  const { session, join, modes } = lobby
  const { pending, scenario, codeKind } = session
  if (scenario) {
    const valid = Boolean(seatCode(lobby) || inviteCode(lobby))
    scenario.start.disabled =
      !(valid || scenario.remembered) || !scenario.select.value || pending
    scenario.select.disabled = pending
  }

  for (const control of [
    join.join,
    join.input,
    modes.joinMode,
    modes.libraryMode,
  ])
    control.disabled = pending

  if (modes.creation) modes.creation.button.disabled = pending

  for (const button of join.kinds) {
    button.disabled = pending
    button.setAttribute(
      'aria-pressed',
      String(button.dataset.codeKind === codeKind),
    )
  }

  join.describe(codeKind)
}

export function renderLobby(lobby: HostedLobby) {
  if (lobby.session.disposed || !lobby.layout.isConnected) return

  renderLibrary(lobby)
  renderSaved(lobby)
  renderAlerts(lobby)
  renderControls(lobby)
}
