import { expect, it } from 'vitest'

import {
  createIsolationSessionKey,
  readHostingRetryState,
} from '../../generated/web/hosting-retry-state.mjs'

const HOSTED_PATH = '/preview/hosting.html'
const SESSION_KEY = 'heroes-goonk.isolation./preview/hosting.html'
const EXTENDED_LIMIT = 4

it('keys the retry count by the current hosting path', () => {
  expect(createIsolationSessionKey(HOSTED_PATH)).toBe(SESSION_KEY)
})

it('preserves the first launch, default limit and an adjusted limit', () => {
  const initial = readHostingRetryState(null)
  const blocked = readHostingRetryState('2')
  const extended = readHostingRetryState('2', { attemptLimit: EXTENDED_LIMIT })

  expect(initial).toEqual({ blocked: false, nextStoredValue: '1' })
  expect(blocked).toEqual({ blocked: true, nextStoredValue: '3' })
  expect(extended).toEqual({ blocked: false, nextStoredValue: '3' })
})

it('keeps the existing storage coercion for empty or malformed values', () => {
  const empty = readHostingRetryState('')
  const malformed = readHostingRetryState('malformed')

  expect(empty).toEqual({ blocked: false, nextStoredValue: '1' })
  expect(malformed).toEqual({ blocked: false, nextStoredValue: 'NaN' })
})
