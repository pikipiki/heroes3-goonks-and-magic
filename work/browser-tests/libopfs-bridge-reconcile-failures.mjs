import assert from 'node:assert/strict'

export async function verifyStorageReconcileFailures(page) {
  const result = await page.evaluate(async () => {
    const root = '/reconcile-errors'
    const mount = { opts: { root }, mountpoint: '/saves' }
    const timestamp = new Date(5000)
    const remotePath = root + '/saves/existing.dat'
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
    await bridge.opfsWrite(root, '/saves/existing.dat', 0, Uint8Array.of(72), 1)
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
    const makeDirectory = window.FS.mkdirTree
    window.FS.mkdirTree = () => {
      throw Error('Cannot create restoration directory')
    }
    const failedRestore = await reconcile(
      remote({ '/saves/folder': { timestamp, isDir: true, mode: 0o040755 } }),
      local(skip),
    )
    window.FS.mkdirTree = makeDirectory
    return { missingLocal, missingRemote, missingRemoval, failedRestore }
  })

  assert.match(result.missingLocal, /ENOENT \/saves\/vanished\.dat/)
  assert.equal(typeof result.missingRemote, 'string')
  assert(result.missingRemote.length > 0)
  assert.match(result.missingRemoval, /ENOENT \/saves\/removed\.dat/)
  assert.equal(result.failedRestore, 'Cannot create restoration directory')
  await verifyStorageWriteFailures(page)
}

async function verifyStorageWriteFailures(page) {
  const result = await page.evaluate(async () => {
    const root = '/reconcile-write-errors'
    const mount = { opts: { root }, mountpoint: '/saves' }
    const timestamp = new Date(5000)
    const remotePath = root + '/saves/existing.dat'
    const bridge = window.OPFS
    const remote = (entries) => ({ type: 'remote', entries })
    const local = (entries) => ({ type: 'local', entries })
    const skip = {}
    window.resetFakeFs()
    const reconcile = (source, destination) =>
      new Promise((resolve) => {
        bridge.reconcile(mount, source, destination, (error) =>
          resolve(error?.message ?? null),
        )
      })

    await bridge.opfsList(root)
    window.FS.writeFile('/saves/existing.dat', Uint8Array.of(35))
    await bridge.opfsWrite(
      root,
      '/saves/existing.dat/child.sav',
      0,
      Uint8Array.of(72),
      1,
    )
    await bridge.opfsFlush(root)
    const failedWrite = await reconcile(
      local({ ['/saves/existing.dat']: { timestamp } }),
      remote(skip),
    )
    mount.opts.root = root + '/uninitialized'
    const refusedRemoval = await reconcile(
      local(skip),
      remote({ [mount.opts.root + '/never-opened.sav']: { timestamp } }),
    )
    mount.opts.root = root
    const saved = await bridge.opfsRead(
      root,
      '/saves/existing.dat/child.sav',
      0,
      1,
    )
    return {
      failedWrite,
      refusedRemoval,
      kept: [...saved.contents],
      rootOwned: Object.hasOwn(await bridge.opfsList(root), remotePath),
    }
  })

  assert.match(result.failedWrite, /not an entry of requested type/i)
  assert.match(result.refusedRemoval, /directory not found/)
  assert.deepEqual(result.kept, [72])
  assert(result.rootOwned)
}
