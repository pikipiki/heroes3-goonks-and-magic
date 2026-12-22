import { EventEmitter, once } from 'node:events'

export async function createDeliveredTap(page, { limit = 3000 } = {}) {
  const received = new EventEmitter()
  await page.exposeBinding('reportPointerDown', () => received.emit('pointer'))
  await page.addInitScript(() => {
    window.addEventListener('pointerdown', () => reportPointerDown(), true)
  })
  const tapOnce = async (target, options) => {
    const stop = new AbortController()
    const signal = AbortSignal.any([stop.signal, AbortSignal.timeout(limit)])
    const arrival = once(received, 'pointer', { signal }).then(
      () => true,
      () => false,
    )
    try {
      await target.tap(options)
    } catch (error) {
      stop.abort()
      throw error
    }
    return arrival
  }
  return async (target, options) => {
    if (await tapOnce(target, options)) return
    console.warn(
      'The browser dropped a tap before the page. Tapping once more.',
    )
    if (!(await tapOnce(target, options)))
      throw new Error('The page received no pointer event after two taps')
  }
}
