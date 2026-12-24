import { requestHostedMatch } from './hosted-match-request.mjs'
import { isPoolToken } from './hosted-seats.mjs'
const poolPatience = 55000
const seatPatience = 10000
export function createSeatRequests({ endpoint, poolEndpoint }) {
  function send(target, request) {
    const { token, options, query = '', attempt, onWait } = request
    const pooled = target === poolEndpoint
    const url = target + (attempt && pooled ? `?attempt=${attempt}` : query)
    const init = {
      credentials: 'omit',
      redirect: 'error',
      ...options,
      headers: { Authorization: `Bearer ${token}`, ...options?.headers },
    }
    if (attempt && pooled && onWait)
      return requestHostedMatch(url, init, onWait)
    const timeout = AbortSignal.timeout(pooled ? poolPatience : seatPatience)
    const signal =
      init.signal && AbortSignal.any
        ? AbortSignal.any([timeout, init.signal])
        : timeout
    return fetch(url, { ...init, signal })
  }
  return async (request) => {
    const { token, knownEndpoint } = request
    const likely = poolEndpoint && isPoolToken(token) ? poolEndpoint : endpoint
    let target = knownEndpoint || likely
    let response = await send(target, request)
    if (!knownEndpoint && poolEndpoint && response.status === 401) {
      target = target === endpoint ? poolEndpoint : endpoint
      response = await send(target, request)
    }
    return { response, target }
  }
}
