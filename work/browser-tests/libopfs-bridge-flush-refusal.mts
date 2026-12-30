import assert from 'node:assert/strict'

import type { Page } from 'playwright-core'

export async function verifyStorageFlushRefusal(page: Page): Promise<void> {
  const result = await page.evaluate(async () => {
    const root = '/flush-refusal'
    const mount = { opts: { root }, mountpoint: '/saves' }
    const bridge = window.OPFS
    if (bridge === undefined) {
      throw new Error('OPFS fixture was not installed')
    }

    const callWorker = bridge.callWorker
    let failed = false
    window.resetFakeFs()
    bridge.syncFsIgnore = null
    bridge.syncFsOnProgress = null
    await bridge.opfsList(root)
    window.FS.writeFile('/saves/retry.sav', Uint8Array.of(94))
    bridge.callWorker = (type, payload, callback) => {
      if (type === 'flush' && !failed) {
        failed = true
        callback(new Error('Storage became unavailable during flush'))
      } else {
        callWorker(type, payload, callback)
      }
    }

    let rejection: string | null
    try {
      rejection = await new Promise<string | null>((resolve) => {
        bridge.reconcile(
          mount,
          {
            type: 'local',
            entries: { '/saves/retry.sav': { timestamp: new Date(5000) } },
          },
          { type: 'remote', entries: {} },
          (error) => resolve(error?.message ?? null),
        )
      })
    } finally {
      bridge.callWorker = callWorker
    }
    const flushed = await bridge.opfsFlush(root)
    const recovered = await bridge.opfsRead(root, '/saves/retry.sav', 0, 1)
    return { rejection, flushed, bytes: [...recovered.contents] }
  })

  assert.deepEqual(result, {
    rejection: 'Storage became unavailable during flush',
    flushed: { flushed: true },
    bytes: [94],
  })
}
