import { expect, it, vi } from 'vitest'
import { createHostedJoinSchema } from '../../src/browser/hosted-join-schema.mts'
import { readHostedJoinCode } from '../../generated/web/hosted-join-code.mjs'
import type { HostedJoinCodeOptions } from '../../src/browser/hosted-join-code.types.mts'

vi.mock('../../src/browser/engine/schema.mts', () => import('zod/mini'))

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

it('accepts spaced input without changing the value sent to the join controller', () => {
  const schema = createHostedJoinSchema(() => INVITATIONS)
  const code = ' a b c D '

  expect(schema['~standard'].validate({ code })).toEqual({ value: { code } })
})

it('validates against the selected code type and pool at submission time', () => {
  let options = INVITATIONS
  const schema = createHostedJoinSchema(() => options)
  const code = 'ABCD'

  expect(schema['~standard'].validate({ code })).toEqual({ value: { code } })

  options = PERSONAL_CODES

  expect(schema['~standard'].validate({ code })).toMatchObject({
    issues: [{ message: 'hostedJoin.invalidPersonalCode', path: ['code'] }],
  })

  options = WITHOUT_POOL

  expect(schema['~standard'].validate({ code })).toMatchObject({
    issues: [{ message: 'hostedJoin.invalidInvitation', path: ['code'] }],
  })
  expect(schema['~standard'].validate({ code: '#a1B2c3' })).toMatchObject({
    issues: [{ message: 'hostedJoin.matchNumber', path: ['code'] }],
  })
})
