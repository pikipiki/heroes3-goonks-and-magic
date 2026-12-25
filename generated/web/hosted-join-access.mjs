import {
  removeScenarioControls,
  showScenarioControls,
} from './hosted-scenario-controls.mjs'
import { isMatchId } from './hosted-seats.mjs'
const wakingStatuses = [502, 503, 504]
const isAccess = (value) => typeof value === 'object' && value !== null
export function readAccess(answer) {
  if (isAccess(answer)) return answer
  return answer ? {} : null
}
export const isStarting = ({ endpoints }, { response, target }, access) =>
  access?.poolStatus === 'starting' ||
  (target === endpoints.poolEndpoint &&
    wakingStatuses.includes(response.status))
function expireSeat(lobby, trial) {
  const { session, seats, join, translate } = lobby
  seats.forget(trial.remembered)
  session.saved = seats.list()[0]
  lobby.showMode('saved-list')
  join.status.textContent = translate(
    'This access has expired. Enter your seat code.',
    'Cet accès a expiré. Saisis le code de ta place.',
  )
}
function offerScenarios(lobby, trial, { scenarioStatus, scenarios }) {
  const { session, join, translate } = lobby
  if (Array.isArray(scenarios) && scenarios.length) {
    const remembered = session.view === 'saved' ? trial.remembered : undefined
    showScenarioControls(lobby, scenarios, remembered)
    join.status.textContent = translate(
      'Choose the map for the server to start.',
      'Choisis la carte que le serveur doit démarrer.',
    )
    return
  }
  removeScenarioControls(lobby)
  join.status.textContent =
    scenarioStatus === 'choose'
      ? translate(
          'The host must choose a scenario.',
          'L’hôte doit choisir un scénario.',
        )
      : translate(
          'The server is preparing the match. Try again in a moment.',
          'Le serveur prépare la partie. Réessaie dans un instant.',
        )
}
export function acceptAccess(lobby, trial, { response, target }, access) {
  const { remembered } = trial
  const isStale =
    response.status === 401 ||
    (access && access.matchId !== remembered?.matchId)
  if (remembered && isStale) {
    expireSeat(lobby, trial)
    return
  }
  const { matchId, name, players, playable, scenarioStatus } = access ?? {}
  if (!access || !isMatchId(matchId))
    throw new Error('Wrong or unavailable match.')
  if (playable !== true && scenarioStatus) {
    offerScenarios(lobby, trial, access)
    return
  }
  if (access.poolStatus === 'busy') {
    trial.outcome = 'busy'
    lobby.join.status.textContent = lobby.translate(
      'Another match is using the server. Try again when its players are disconnected.',
      'Une autre partie utilise le serveur. Réessaie quand ses joueurs sont déconnectés.',
    )
    return
  }
  if (playable !== true) throw new Error('Match unavailable.')
  return { endpoint: target, matchId, token: trial.token, name, players }
}
