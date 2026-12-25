import { normalizeSeatCode } from './hosted-seats.mjs'
import type {
  HostedJoinCode,
  HostedJoinCodeOptions,
} from './hosted-join-code.types.mjs'

const INVITATION_LENGTH = 4
const INVITATION_PATTERN = /^[A-Z]{4}$/u

export function hostedInvitationCode(
  value: string,
  { kind, poolAvailable }: HostedJoinCodeOptions,
): string {
  if (kind !== 'invite' || !poolAvailable) {
    return ''
  }

  const code = value.replace(/\s/gu, '').toUpperCase()

  if (!INVITATION_PATTERN.test(code)) {
    return ''
  }

  return new Set(code).size === INVITATION_LENGTH ? code : ''
}

export function readHostedJoinCode(
  value: string,
  options: HostedJoinCodeOptions,
): HostedJoinCode | null {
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
