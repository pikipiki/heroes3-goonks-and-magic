import type {
  HostingRetrySettings,
  HostingRetryState,
} from './hosting-retry-state.types.mjs'

const ISOLATION_SESSION_KEY_PREFIX = 'heroes-goonk.isolation.'
const DEFAULT_RETRY_ATTEMPT_LIMIT = 2

export function createIsolationSessionKey(pathname: string): string {
  const sessionKey = ISOLATION_SESSION_KEY_PREFIX + pathname

  return sessionKey
}

export function readHostingRetryState(
  storedValue: string | null,
  settings: HostingRetrySettings = {},
): HostingRetryState {
  const storedAttemptValue = storedValue || 0
  const attemptCount = Number(storedAttemptValue)
  const attemptLimit = settings.attemptLimit ?? DEFAULT_RETRY_ATTEMPT_LIMIT
  const blocked = attemptCount >= attemptLimit
  const nextAttemptCount = attemptCount + 1
  const nextStoredValue = String(nextAttemptCount)

  return { blocked, nextStoredValue }
}
