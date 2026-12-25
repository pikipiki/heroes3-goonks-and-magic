import { translate, type OnlineLobbyState } from './online-lobby-state.mjs'
import { onlineRoomButton } from './online-room-entry.mjs'
import { scenarioTitle } from './scenario-title.mjs'
import { escapeUI } from './ui/material-components.mjs'

function playersMarkup({
  onlineHost,
  onlinePlayers,
  onlinePlayerCount,
  onlineRoomLimit,
}: OnlineLobbyState) {
  const count = onlinePlayerCount || 0
  const seats = onlineRoomLimit ? `${count}/${onlineRoomLimit}` : String(count)
  const names = (onlinePlayers ?? []).map(
    (name) => `<li>${escapeUI(name)}</li>`,
  )

  return `<section><h3>${translate('Players in the room', 'Joueurs dans le salon')} · ${seats}</h3>
        ${names.length ? `<ul>${names.join('')}</ul>` : ''}
        ${count < 2 ? `<p>${translate('Waiting for another player to join.', 'En attente d’un autre joueur.')}</p>` : ''}
        ${onlineHost ? onlineRoomButton(translate('Invite players', 'Inviter des joueurs'), 'invite') : ''}</section>`
}

function factionMarkup({
  onlineFactions,
  onlineRandomFaction,
  onlineFaction,
}: OnlineLobbyState) {
  if (!onlineFactions || onlineFactions.length <= 1) return ''

  const random = { id: -1, name: translate('Random', 'Aléatoire') }
  const options = [...(onlineRandomFaction ? [random] : []), ...onlineFactions]
    .map(
      ({ id: faction, name }) =>
        `<option value="${faction}"${faction === onlineFaction ? ' selected' : ''}>${escapeUI(name)}</option>`,
    )
    .join('')

  return `<label>${translate('Your castle', 'Ton château')}<select data-online-faction>${options}</select></label>`
}

function hostScenarioMarkup({
  onlineHost,
  onlineLoading,
  onlineRoomLimit,
  onlineTurnMinutes,
  selectedMap,
}: OnlineLobbyState) {
  if (!onlineHost || onlineLoading) return ''

  const timer = onlineTurnMinutes
    ? `${onlineTurnMinutes} min`
    : translate('Off', 'Désactivé')
  const choose = onlineRoomButton(
    translate('Choose a scenario', 'Choisir un scénario'),
    'scenario',
    { disabled: !onlineRoomLimit },
  )
  const limit = onlineRoomButton(
    `${translate('Turn timer', 'Chrono')} · ${timer}`,
    'timer',
    { disabled: !selectedMap },
  )

  return `<div class="online-pair">${choose}${limit}</div>`
}

function cheatsMarkup({
  onlineHost,
  onlineLoading,
  onlineCheatsAllowed,
}: OnlineLobbyState) {
  return `<label class="online-cheats-option"><input type="checkbox" data-online-cheats ${onlineCheatsAllowed ? 'checked' : ''} ${!onlineHost || onlineLoading ? 'disabled' : ''}>${translate('Allow cheats', 'Autoriser la triche')}</label>`
}

export function roomMarkup(state: OnlineLobbyState) {
  const { onlineHost, onlineLoading, onlineSaveAvailable, selectedMap } = state
  const scenario = selectedMap
    ? `<p translate="no">${escapeUI(scenarioTitle(selectedMap))}</p>`
    : `<p>${translate('No scenario selected.', 'Aucun scénario sélectionné.')}</p>`
  const save =
    onlineHost && onlineLoading && onlineSaveAvailable
      ? onlineRoomButton(
          translate('Last online save', 'Dernière sauvegarde en ligne'),
          'save',
        )
      : ''

  return `${playersMarkup(state)}
        <section><h3>${translate('Scenario', 'Scénario')}</h3>${scenario}
        ${factionMarkup(state)}
        ${hostScenarioMarkup(state)}
        ${cheatsMarkup(state)}
        ${save}</section>`
}

export function startMarkup(
  state: OnlineLobbyState,
  sending: string,
  pendingScenario: number | undefined,
) {
  if (!state.onlineHost)
    return `<p>${translate('Waiting for the host to start.', 'En attente du lancement par l’hôte.')}</p>`

  const ready = state.onlineLoading
    ? state.onlineCanResume
    : state.onlineScenarioFits !== false
  const canStart =
    pendingScenario === undefined &&
    (state.onlinePlayerCount || 0) >= 2 &&
    Boolean(state.selectedMap) &&
    ready
  const idle = state.onlineLoading
    ? translate('Resume game', 'Reprendre')
    : translate('Start game', 'Commencer')

  return onlineRoomButton(
    sending ? translate('Starting…', 'Démarrage…') : idle,
    'start',
    { primary: true, disabled: !canStart || Boolean(sending) },
  )
}
