import assert from 'node:assert/strict'

import type { Page } from 'playwright-core'
import type { FixtureRetryResult } from './libopfs-bridge-fixture.types.mts'

async function retryInterruptedWrite(
  page: Page,
  failureStage: 'local' | 'remote',
): Promise<FixtureRetryResult> {
  return page.evaluate(async (stage) => {
    const root = '/sync-recovery-' + stage
    const path = '/saves/retry.sav'
    const mount = {
      opts: { root, folder: root + '/saves' },
      mountpoint: '/saves',
    }
    const bridge = window.OPFS
    if (bridge === undefined) {
      throw new Error('OPFS fixture was not installed')
    }

    window.resetFakeFs()
    const filesystem = window.FS
    const stat = filesystem.stat
    let enumerations = 0
    bridge.mount(mount)
    filesystem.writeFile(path, Uint8Array.of(7, 8, 9))
    filesystem.stat = (entry) => {
      enumerations++
      if (stage === 'local' && enumerations === 1) {
        throw Error('Save changed during enumeration')
      }
      return stat(entry)
    }

    try {
      if (stage === 'remote') {
        await bridge.opfsList(root)
        const conflictingPath = '/not-a-folder'
        await bridge.opfsWrite(root, conflictingPath, 0, Uint8Array.of(1), 1)
        mount.opts.root = root + conflictingPath
      }

      const sync: () => Promise<string | undefined> = () =>
        new Promise((resolve) => {
          bridge.syncfs(mount, false, (error) => resolve(error?.message))
        })
      const initialError = await sync()
      mount.opts.root = root
      const previousEnumerations = enumerations
      const retry = sync()
      const started = enumerations > previousEnumerations
      if (!started) return { initialError, started }

      const retryError = await retry
      if (retryError) return { initialError, started, retryError }
      const persisted = await bridge.opfsRead(root, path, 0, 3)
      return { initialError, started, bytes: [...persisted.contents] }
    } finally {
      filesystem.stat = stat
    }
  }, failureStage)
}

export async function verifyStorageResynchronization(
  page: Page,
): Promise<void> {
  assert.deepEqual(await retryInterruptedWrite(page, 'local'), {
    initialError: 'Save changed during enumeration',
    started: true,
    bytes: [7, 8, 9],
  })
  assert.deepEqual(await retryInterruptedWrite(page, 'remote'), {
    initialError:
      'The path supplied exists, but was not an entry of requested type.',
    started: true,
    bytes: [7, 8, 9],
  })
}
