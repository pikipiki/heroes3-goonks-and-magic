import assert from 'node:assert/strict'

const expectedEntries = {
  materializations: 1,
  loaded: [12, 14],
  unsupported: { error: 'node type not supported' },
  unsupportedLoad: { error: 'node type not supported' },
  ignoredError: null,
  symbolicPresent: true,
  outsideWrite: { error: 'path is not in the mount point' },
  outsideDeletion: { error: 'path is not in the mount point' },
  keptError: null,
  kept: [31],
  deletedError: null,
  stillPresent: false,
}

export async function verifyStorageEntries(page) {
  const result = await page.evaluate(async () => {
    const root = '/entry-fixture'
    const path = root + '/existing.dat'
    const bridge = window.OPFS
    const invoke = (method, ...args) =>
      new Promise((resolve) => {
        bridge[method](...args, (error, value) =>
          resolve(error ? { error: error.message } : { value }),
        )
      })
    window.resetFakeFs()
    const filesystem = window.FS
    let materializations = 0
    filesystem.writeFile('/saves/lazy.bin', new Uint8Array())
    const lazy = filesystem.lookupPath('/saves/lazy.bin').node
    lazy.goonkMaterialize = () => {
      materializations++
      lazy.contents = Uint8Array.of(12, 14)
    }

    const loaded = await invoke('loadLocalEntry', '/saves/lazy.bin')
    const timestamp = new Date(5000)
    const unsupported = await invoke('storeLocalEntry', '/saves/symbolic', {
      mode: 0o120777,
      timestamp,
    })
    filesystem._nodes.set('/saves/symbolic', {
      mode: 0o120777,
      mtime: timestamp,
    })
    const unsupportedLoad = await invoke('loadLocalEntry', '/saves/symbolic')
    const ignored = await invoke('removeLocalEntry', '/saves/symbolic')
    const mount = { opts: { root }, mountpoint: '/saves' }
    const outsideWrite = await invoke('storeRemoteEntry', mount, '/elsewhere', {
      mode: 0o100666,
      timestamp,
    })
    const outsideDeletion = await invoke(
      'removeRemoteEntry',
      mount,
      '/elsewhere',
    )
    await bridge.opfsList(root)
    await bridge.opfsWrite(root, '/existing.dat', 0, Uint8Array.of(31), 1)
    await bridge.opfsFlush(root)

    const local = { type: 'local', entries: {} }
    const entries = await bridge.opfsList(root)
    const remote = { type: 'remote', entries }
    bridge.syncFsIgnore = (target, operation, entry) =>
      target === 'remote' && operation === 'remove' && entry === path
    const kept = await invoke('reconcile', mount, local, remote)
    const readKept = await bridge.opfsRead(root, '/existing.dat', 0, 1)
    bridge.syncFsIgnore = null
    const deleted = await invoke('reconcile', mount, local, remote)
    const remaining = await bridge.opfsList(root)
    return {
      materializations,
      loaded: [...loaded.value.contents],
      unsupported,
      unsupportedLoad,
      ignoredError: ignored.error ?? null,
      symbolicPresent: filesystem._nodes.has('/saves/symbolic'),
      outsideWrite,
      outsideDeletion,
      keptError: kept.error ?? null,
      kept: [...readKept.contents],
      deletedError: deleted.error ?? null,
      stillPresent: Object.hasOwn(remaining, path),
    }
  })

  assert.deepEqual(result, expectedEntries)
}
