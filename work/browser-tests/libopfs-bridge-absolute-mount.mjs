import assert from 'node:assert/strict'

export async function verifyStorageAbsoluteMount(page) {
  const result = await page.evaluate(async () => {
    const root = '/absolute-mount'
    const path = root + '/checkpoint.sav'
    const timestamp = new Date(5000)
    const mount = { opts: { root }, mountpoint: root }
    const bridge = window.OPFS
    window.resetFakeFs()
    bridge.syncFsIgnore = null
    bridge.syncFsOnProgress = null
    const filesystem = window.FS
    const reconcile = (source, destination) =>
      new Promise((resolve) => {
        bridge.reconcile(mount, source, destination, (error) =>
          resolve(error?.message ?? null),
        )
      })
    const local = (entries) => ({ type: 'local', entries })
    const remote = (entries) => ({ type: 'remote', entries })
    await bridge.opfsList(root)
    filesystem.mkdirTree(root)
    filesystem.writeFile(path, Uint8Array.of(71, 72))
    const created = await reconcile(
      local({ [path]: { timestamp } }),
      remote({}),
    )
    const saved = await bridge.opfsRead(root, '/checkpoint.sav', 0, 2)
    const stored = await bridge.opfsList(root)
    const removed = await reconcile(local({}), remote(stored))
    const empty = await bridge.opfsList(root)
    const wasRemoved = !Object.hasOwn(empty, path)

    filesystem.mkdirTree(path)
    const recreated = await reconcile(
      local({ [path]: { timestamp } }),
      remote({}),
    )
    const directories = await bridge.opfsList(root)
    return {
      created,
      bytes: [...saved.contents],
      removed,
      wasRemoved,
      recreated,
      recreatedDirectory: directories[path]?.isDir,
    }
  })

  assert.deepEqual(result, {
    created: null,
    bytes: [71, 72],
    removed: null,
    wasRemoved: true,
    recreated: null,
    recreatedDirectory: true,
  })
}
