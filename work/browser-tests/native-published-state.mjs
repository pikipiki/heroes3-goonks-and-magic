import assert from 'node:assert/strict'
import { EventEmitter, once } from 'node:events'

const responseLimit = 120000

export async function followPublishedState(page) {
  const published = new EventEmitter()
  published.setMaxListeners(0)
  let latest = null
  await page.exposeFunction('reportPublishedState', (snapshot) => {
    latest = JSON.parse(snapshot)
    published.emit('state', latest)
  })
  await page.addInitScript(() => {
    addEventListener(
      'goonk-state',
      (event) => reportPublishedState(JSON.stringify(event.detail)),
      { capture: true },
    )
  })
  const until = async (accept, message, limit = responseLimit) => {
    const signal = AbortSignal.timeout(limit)
    while (!latest || !accept(latest))
      await once(published, 'state', { signal }).catch(() =>
        assert.fail(`${message} (mode ${latest?.mode})`),
      )
    return latest
  }
  return {
    until,
    current: () => latest,
    untilMode: (mode) =>
      until((state) => state.mode === mode, `The engine reaches ${mode}`),
    onState: (listener) => {
      published.on('state', listener)
      return () => published.off('state', listener)
    },
  }
}
