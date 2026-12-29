import assert from 'node:assert/strict'

async function seedFiles(page) {
  await page.evaluate(async () => {
    const root = '/permission-loss'
    const bridge = window.OPFS ?? (await import('/opfs-worker.js'))
    await bridge.opfsList(root)
    await bridge.opfsWrite(root, '/denied.sav', 0, Uint8Array.of(54), 1)
    await bridge.opfsWrite(root, '/interrupted.sav', 0, Uint8Array.of(62), 1)
    await bridge.opfsWrite(root, '/healthy.sav', 0, Uint8Array.of(99), 1)
    await bridge.opfsFlush(root)
  })
}

export async function verifyStoragePermissionLoss(page) {
  const [worker] = page.workers()
  assert(worker, 'Expected one active application worker')
  await seedFiles(page)
  await worker.evaluate(() => {
    const prototype = FileSystemFileHandle.prototype
    const directoryPrototype = FileSystemDirectoryHandle.prototype
    self.fixtureDirectoryEntries = directoryPrototype.entries
    directoryPrototype.entries = async function* observedEntries() {
      yield* self.fixtureDirectoryEntries.call(this)
      if (this.name === 'permission-loss') {
        yield ['unsupported', { kind: 'unsupported' }]
      }
    }
    self.fixtureOpenAccess = prototype.createSyncAccessHandle
    prototype.createSyncAccessHandle = function openAccess(...args) {
      if (this.name === 'denied.sav') {
        return Promise.reject(
          new DOMException('Storage permission was lost', 'NotAllowedError'),
        )
      }
      if (this.name === 'interrupted.sav') {
        return Promise.reject('Access was interrupted')
      }
      return self.fixtureOpenAccess.apply(this, args)
    }
  })

  let observed
  try {
    observed = await page.evaluate(async () => {
      const root = '/permission-loss'
      const bridge = window.OPFS ?? (await import('/opfs-worker.js'))
      const readFailure = (path) =>
        bridge.opfsRead(root, path, 0, 1).then(
          () => null,
          (error) => ({ name: error.name, message: error.message }),
        )
      const denied = await readFailure('/denied.sav')
      const interrupted = await readFailure('/interrupted.sav')
      const healthy = await bridge.opfsRead(root, '/healthy.sav', 0, 1)
      const entries = await bridge.opfsList(root)
      const unexpectedHandle = Object.hasOwn(entries, root + '/unsupported')
      return {
        denied,
        interrupted,
        healthy: [...healthy.contents],
        healthyLength: entries[root + '/healthy.sav'].length,
        unexpectedHandle,
      }
    })
  } finally {
    await worker.evaluate(() => {
      FileSystemFileHandle.prototype.createSyncAccessHandle =
        self.fixtureOpenAccess
      FileSystemDirectoryHandle.prototype.entries = self.fixtureDirectoryEntries
      delete self.fixtureDirectoryEntries
      delete self.fixtureOpenAccess
    })
  }
  assert.equal(observed.denied?.message, 'Storage permission was lost')
  assert.equal(
    observed.denied.name,
    (await page.evaluate(() => Boolean(window.OPFS)))
      ? 'Error'
      : 'NotAllowedError',
  )
  assert.deepEqual(observed.interrupted, {
    name: 'Error',
    message: 'Access was interrupted',
  })
  assert.deepEqual(observed.healthy, [99])
  assert.equal(observed.healthyLength, 1)
  assert.equal(observed.unexpectedHandle, false)
}
