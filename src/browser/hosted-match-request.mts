import { startWait } from './timed-wait.mjs'

const patience = 95000
const longestAttempt = 60000
const firstDelay = 750
const longestDelay = 3000
const wakingStatuses = [502, 503, 504]

const isTransient = (error: unknown) =>
  error instanceof Error &&
  (error.name === 'TimeoutError' || error instanceof TypeError)

export async function requestHostedMatch(
  url: string | URL,
  options?: RequestInit,
  onWait?: () => void,
): Promise<Response> {
  const deadline = performance.now() + patience
  let delay = firstDelay
  for (;;) {
    let response: Response | undefined
    let failure: unknown
    try {
      const remaining = Math.ceil(deadline - performance.now())
      const limit = Math.max(1, Math.min(longestAttempt, remaining))
      const signal = AbortSignal.timeout(limit)
      response = await fetch(url, { ...options, signal })
      if (!wakingStatuses.includes(response.status)) return response
    } catch (error) {
      if (!isTransient(error)) throw error

      failure = error
    }

    if (performance.now() + delay >= deadline) {
      if (response) return response

      throw failure
    }

    onWait?.()
    await startWait(delay).finished
    delay = Math.min(delay * 2, longestDelay)
  }
}
