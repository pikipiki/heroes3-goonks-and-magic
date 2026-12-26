import {
  hostedInvitationCode,
  hostedJoinCodeHintKey,
} from './hosted-join-code.mjs'
import { normalizeSeatCode } from './hosted-seats.mjs'
const statusViews = new Set(['saved', 'join', 'saved-list'])
export function seatCode({ join }) {
  return normalizeSeatCode(join.readCode())
}
export function inviteCode({ join, session, endpoints }) {
  return hostedInvitationCode(join.readCode(), {
    kind: session.codeKind,
    poolAvailable: Boolean(endpoints.poolEndpoint),
  })
}
export function alertSeat(lobby) {
  if (lobby.join.readCode().trim()) return { token: seatCode(lobby) }
  const { saved } = lobby.session
  return {
    token: normalizeSeatCode(saved?.token ?? ''),
    endpoint: saved?.endpoint,
    matchId: saved?.matchId,
  }
}
export const sameAlertSeat = (state, seat) =>
  state.token === seat.token &&
  state.endpoint === seat.endpoint &&
  state.matchId === seat.matchId
export function showActionStatus({ join, session }, message) {
  const { status } = join
  status.textContent = message
  if (status.isConnected && statusViews.has(session.view))
    status.scrollIntoView({ block: 'nearest' })
}
export function codeHint(
  { join, session, translate },
  value = join.readCode(),
) {
  const message = hostedJoinCodeHintKey(value, session.codeKind)
  if (message === 'hostedJoin.matchNumber') {
    return translate(
      'This is the match number. Ask the host for the invitation code.',
      'Ceci est le numéro de la partie. Demande à l’hôte son code d’invitation.',
    )
  }
  return message === 'hostedJoin.invalidPersonalCode'
    ? translate(
        'Paste your personal code to resume your seat.',
        'Colle ton code personnel pour retrouver ta place.',
      )
    : translate(
        'Enter the four-letter invitation code.',
        'Saisis les quatre lettres du code d’invitation.',
      )
}
export function restartBackground({ session }) {
  session.background.abort()
  session.background = new AbortController()
}
