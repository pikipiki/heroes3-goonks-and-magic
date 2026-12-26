import { normalizeSeatCode } from './hosted-seats.mjs'
const INVITATION_LENGTH = 4
const INVITATION_PATTERN = /^[A-Z]{4}$/u
const MATCH_NUMBER_PATTERN = /^#?[a-f0-9]{6}$/iu
export function hostedInvitationCode(value, { kind, poolAvailable }) {
  if (kind !== 'invite' || !poolAvailable) {
    return ''
  }
  const code = value.replace(/\s/gu, '').toUpperCase()
  if (!INVITATION_PATTERN.test(code)) {
    return ''
  }
  return new Set(code).size === INVITATION_LENGTH ? code : ''
}
export function readHostedJoinCode(value, options) {
  const token = normalizeSeatCode(value)
  if (token) {
    return { kind: 'personal', token }
  }
  const code = hostedInvitationCode(value, options)
  if (!code) {
    return null
  }
  return { kind: 'invite', code }
}
export function hostedJoinCodeHintKey(value, kind) {
  if (MATCH_NUMBER_PATTERN.test(value.trim())) {
    return 'hostedJoin.matchNumber'
  }
  return kind === 'personal'
    ? 'hostedJoin.invalidPersonalCode'
    : 'hostedJoin.invalidInvitation'
}
