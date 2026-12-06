import assert from 'node:assert/strict'

export async function verifyStorageReconcileFailures(page) {
  const result = await page.evaluate(async () => {
    const root = '/reconcile-errors'
    const mount = { opts: { root }, mountpoint: '/saves' }
    const timestamp = new Date(5000)
    const remotePath = root + '/existing.dat'
    const bridge = window.OPFS
    const remote = (entries) => ({ type: 'remote', entries })
    const local = (entries) => ({ type: 'local', entries })
    const skip = {}
    window.resetFakeFs()
    bridge.syncFsIgnore = null
    bridge.syncFsOnProgress = null

    const reconcile = (source, destination) =>
      new Promise((resolve) => {
        bridge.reconcile(mount, source, destination, (error) =>
          resolve(error?.message ?? null),
        )
      })
    await bridge.opfsList(root)
    await bridge.opfsWrite(root, '/existing.dat', 0, Uint8Array.of(72), 1)
    await bridge.opfsFlush(root)

    const missingLocal = await reconcile(
      local({
        ['/saves/vanished.dat']: { timestamp },
      }),
      remote(skip),
    )
    const missingRemote = await reconcile(
      remote({
        ['/saves/missing.dat']: { timestamp, path: root + '/missing.dat' },
      }),
      local(skip),
    )
    const missingRemoval = await reconcile(
      remote(skip),
      local({
        ['/saves/removed.dat']: { timestamp },
      }),
    )
    const saved = await bridge.opfsRead(root, '/existing.dat', 0, 1)
    return {
      missingLocal,
      missingRemote,
      missingRemoval,
      kept: [...saved.contents],
      rootOwned: Object.hasOwn(await bridge.opfsList(root), remotePath),
    }
  })

  assert.match(result.missingLocal, /ENOENT \/saves\/vanished\.dat/)
  assert.equal(typeof result.missingRemote, 'string')
  assert(result.missingRemote.length > 0)
  assert.match(result.missingRemoval, /ENOENT \/saves\/removed\.dat/)
  assert.deepEqual(result.kept, [72])
  assert(result.rootOwned)
}
