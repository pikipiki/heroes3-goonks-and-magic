import { normalizeSeatCode } from './hosted-seats.mjs'
const invitationPattern = /^[A-Z]{4}$/
const matchNumberPattern = /^#?[a-f0-9]{6}$/i
const statusViews = new Set(['saved', 'join', 'saved-list'])
export const seatCode = ({ join }) => normalizeSeatCode(join.input.value)
export function inviteCode({ join, session, endpoints }) {
  const code = join.input.value.replace(/\s/g, '').toUpperCase()
  const usable =
    session.codeKind === 'invite' &&
    endpoints.poolEndpoint &&
    invitationPattern.test(code) &&
    new Set(code).size === 4
  return usable ? code : ''
}
export function alertSeat(lobby) {
  if (lobby.join.input.value.trim()) return { token: seatCode(lobby) }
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
export function codeHint({ join, session, translate }) {
  if (matchNumberPattern.test(join.input.value.trim()))
    return translate(
      'This is the match number. Ask the host for the invitation code.',
      'Ceci est le numéro de la partie. Demande à l’hôte son code d’invitation.',
    )
  return session.codeKind === 'personal'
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
