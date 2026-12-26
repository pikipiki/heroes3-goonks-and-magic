import { expect, it } from 'vitest'
import { readHostedJoinCode } from '../../src/browser/hosted-join-code.mts'
import type { HostedJoinCodeOptions } from '../../src/browser/hosted-join-code.types.mts'

const INVITATIONS: HostedJoinCodeOptions = {
  kind: 'invite',
  poolAvailable: true,
}
const PERSONAL_CODES: HostedJoinCodeOptions = {
  kind: 'personal',
  poolAvailable: true,
}
const WITHOUT_POOL: HostedJoinCodeOptions = {
  kind: 'invite',
  poolAvailable: false,
}

it('normalizes an invitation only when the invitation mode can claim it', () => {
  const rawCode = '  a b\tc D '

  expect(readHostedJoinCode(rawCode, INVITATIONS)).toEqual({
    kind: 'invite',
    code: 'ABCD',
  })
  expect(readHostedJoinCode(rawCode, PERSONAL_CODES)).toBeNull()
  expect(readHostedJoinCode(rawCode, WITHOUT_POOL)).toBeNull()
})

it.each(['AABC', 'AB0D', 'ABCDE', 'AB-CD', '#a1B2c3', ''])(
  'rejects %s as an invitation or a personal code',
  (rawCode) => {
    expect(readHostedJoinCode(rawCode, INVITATIONS)).toBeNull()
  },
)

it('recognizes a personal code regardless of the initial mode and pool', () => {
  const rawCode = 'oIl-234-567-8aB'
  const expected = { kind: 'personal', token: '0112345678AB' }

  expect(readHostedJoinCode(rawCode, INVITATIONS)).toEqual(expected)
  expect(readHostedJoinCode(rawCode, PERSONAL_CODES)).toEqual(expected)
  expect(readHostedJoinCode(rawCode, WITHOUT_POOL)).toEqual(expected)
})

it('preserves the case and separators of a historical personal code', () => {
  const token = 'Aa-_' + 'Z'.repeat(39)
  const rawCode = ` ${token.slice(0, 4)} ${token.slice(4)} `

  expect(readHostedJoinCode(rawCode, PERSONAL_CODES)).toEqual({
    kind: 'personal',
    token,
  })
})
