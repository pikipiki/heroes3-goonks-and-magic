const transientStatuses = [408, 429, 500, 502, 503, 504]
const firstDelay = 400
const allowedRetries = 2
const activeWaits = new Set()
function waitForRetry(duration) {
  const signal = AbortSignal.timeout(duration)
  activeWaits.add(signal)
  return new Promise((resume) => {
    signal.addEventListener(
      'abort',
      () => {
        activeWaits.delete(signal)
        resume()
      },
      { once: true },
    )
  })
}
export async function downloadFetch(
  address,
  options,
  { fetcher = fetch, pause = waitForRetry } = {},
) {
  for (let attempt = 0; ; attempt++) {
    const delay = firstDelay * 2 ** attempt
    let response
    try {
      response = await fetcher(address, options)
    } catch (error) {
      if (attempt >= allowedRetries) throw error
      await pause(delay)
      continue
    }
    if (
      attempt >= allowedRetries ||
      !transientStatuses.includes(response.status)
    )
      return response
    await response.body?.cancel()
    await pause(delay)
  }
}
