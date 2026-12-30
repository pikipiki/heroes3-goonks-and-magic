import assert from 'node:assert/strict'

import type { Page } from 'playwright-core'
import type {
  FixtureMountOptions,
  FixtureSnapshot,
} from './libopfs-bridge-fixture.types.mts'

export async function verifyStorageBatches(page: Page): Promise<void> {
  const result = await page.evaluate(async () => {
    const root = '/batch-fixture'
    const folder = root + '/saves'
    const mount = { opts: { root, folder }, mountpoint: '/saves' }
    const bridge = window.OPFS
    if (bridge === undefined) {
      throw new Error('OPFS fixture was not installed')
    }

    window.resetFakeFs()
    bridge.mount(mount)
    bridge.syncFsIgnore = null
    const progress: number[] = []
    bridge.syncFsOnProgress = (percent) => progress.push(percent)

    const sync: () => Promise<void> = () =>
      new Promise((resolve, reject) => {
        bridge.syncfs(mount, false, (error) =>
          error ? reject(error) : resolve(),
        )
      })

    await sync()
    const initiallyEmpty = Object.keys(await bridge.opfsList(root)).length === 0
    for (let index = 0; index < 105; index++) {
      const name = `save-${String(index).padStart(3, '0')}.dat`
      window.FS.writeFile('/saves/' + name, Uint8Array.of(index, 255 - index))
    }

    await sync()
    const listed = await bridge.opfsList(root)
    const last = await bridge.opfsRead(root, '/saves/save-104.dat', 0, 2)
    const outsidePath = root + '/outside.dat'
    await bridge.opfsWrite(root, '/outside.dat', 0, Uint8Array.of(81), 1)
    await bridge.opfsFlush(root)

    const remoteEntries: (
      options: FixtureMountOptions,
    ) => Promise<FixtureSnapshot['entries']> = (options) =>
      new Promise((resolve, reject) => {
        bridge.getRemoteSet(
          { opts: options, mountpoint: '/mount' },
          (error, set) => (error ? reject(error) : resolve(set.entries)),
        )
      })
    const scoped = await remoteEntries({ root, folder })
    const unscoped = await remoteEntries({ root })
    if (
      scoped['/mount/save-104.dat'] === undefined ||
      unscoped['/mount/outside.dat'] === undefined
    ) {
      throw new Error('Expected the saved batch and the unscoped OPFS entry')
    }

    return {
      initiallyEmpty,
      batchFiles: Object.values(listed).filter((entry) => !entry.isDir).length,
      last: [...last.contents],
      progress: [...progress],
      scopedLast: scoped['/mount/save-104.dat'].length,
      excludedFromScope: !Object.hasOwn(scoped, '/mount/outside.dat'),
      outside: unscoped['/mount/outside.dat'].path === outsidePath,
    }
  })

  assert.deepEqual(result, {
    initiallyEmpty: true,
    batchFiles: 105,
    last: [104, 151],
    progress: Array.from({ length: 101 }, (unused, index) => index),
    scopedLast: 2,
    excludedFromScope: true,
    outside: true,
  })
}
