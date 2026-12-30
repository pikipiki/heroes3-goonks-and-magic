import assert from 'node:assert/strict'

import type { Page } from 'playwright'
import type { AutoPersistMount } from './libopfs-bridge-fixture.types.mts'

export async function verifyStorageAutopersist(page: Page): Promise<void> {
  const result = await page.evaluate(async () => {
    const root = '/autopersist-fixture'
    const mount: AutoPersistMount = {
      opts: { root, folder: root + '/saves', autoPersist: true },
      mountpoint: '/saves',
    }
    const bridge = window.OPFS

    if (bridge === undefined) {
      throw new Error('OPFS was not installed')
    }

    const originalSync = bridge.syncfs
    const firstPersisted = Promise.withResolvers<void>()
    const completed = Promise.withResolvers<void>()
    let activeRuns = 0
    let completeFirst: (() => void) | undefined

    window.resetFakeFs()
    bridge.syncfs = (target, populate, onComplete) => {
      activeRuns++
      if (activeRuns === 1) {
        originalSync(target, populate, (error) => {
          if (error) firstPersisted.reject(error)
          else {
            completeFirst = () => onComplete(null)
            firstPersisted.resolve()
          }
        })
      } else {
        originalSync(target, populate, (error) => {
          onComplete(error)
          if (error) completed.reject(error)
          else completed.resolve()
        })
      }
    }

    try {
      const mounted = bridge.mount(mount)
      const node = mounted.node_ops.mknod('/saves', 'checkpoint.bin', 0o100666)
      const stream = { node }
      node.stream_ops.close(stream)
      delete node.memfs_stream_ops.close
      await firstPersisted.promise
      const before = await bridge.opfsList(root)
      const payload = Uint8Array.of(81, 19, 20)
      node.stream_ops.write(stream, payload, 0, payload.length, 0, false)
      node.mtime = new Date(node.mtime.getTime() + 1000)
      node.stream_ops.close(stream)

      if (completeFirst === undefined) {
        throw new Error('Missing first persistence callback')
      }

      completeFirst()
      await completed.promise
      const saved = await bridge.opfsRead(root, '/saves/checkpoint.bin', 0, 3)
      const checkpointKey = root + '/saves/checkpoint.bin'

      if (before[checkpointKey] === undefined) {
        throw new Error('Missing persisted checkpoint')
      }

      return {
        runs: activeRuns,
        initialLength: before[checkpointKey].length,
        idle: mount.opfsPersistState === 0,
        saved: [...saved.contents],
      }
    } finally {
      bridge.syncfs = originalSync
    }
  })

  assert.deepEqual(result, {
    runs: 2,
    initialLength: 0,
    idle: true,
    saved: [81, 19, 20],
  })
}
