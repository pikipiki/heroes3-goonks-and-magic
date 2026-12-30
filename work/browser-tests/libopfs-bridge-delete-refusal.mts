import assert from 'node:assert/strict'

import type { Page } from 'playwright-core'

export async function verifyStorageDeleteRefusal(page: Page): Promise<void> {
  const [worker] = page.workers()
  assert(worker, 'Expected one active application worker')
  await page.evaluate(async () => {
    const root = '/delete-refusal'
    const bridge = window.OPFS
    if (bridge === undefined) {
      throw new Error('OPFS fixture was not installed')
    }

    await bridge.opfsList(root)
    await bridge.opfsWrite(root, '/protected.sav', 0, Uint8Array.of(74), 1)
    await bridge.opfsWrite(root, '/busy.sav', 0, Uint8Array.of(39), 1)
    await bridge.opfsFlush(root)
  })

  await worker.evaluate(() => {
    const prototype = FileSystemDirectoryHandle.prototype
    self.fixtureRemoveEntry = prototype.removeEntry
    prototype.removeEntry = function removeFixture(name, options) {
      if (name === 'protected.sav') {
        return Promise.reject(
          new DOMException('The file is write-protected', 'NotAllowedError'),
        )
      }
      if (name === 'busy.sav') return Promise.reject()
      if (self.fixtureRemoveEntry === undefined) {
        throw new Error('Original directory entry removal was not saved')
      }

      return self.fixtureRemoveEntry.call(this, name, options)
    }
  })

  let observed
  try {
    observed = await page.evaluate(async () => {
      const root = '/delete-refusal'
      const bridge = window.OPFS
      if (bridge === undefined) {
        throw new Error('OPFS fixture was not installed')
      }

      const result = await bridge.opfsUnlink(root, [
        '/protected.sav',
        '/busy.sav',
      ])
      const disk = await navigator.storage.getDirectory()
      const directory = await disk.getDirectoryHandle(root.slice(1))
      const kept = []
      for (const name of ['protected.sav', 'busy.sav']) {
        const handle = await directory.getFileHandle(name)
        const snapshot = await (await handle.getFile()).arrayBuffer()
        kept.push([...new Uint8Array(snapshot)])
      }
      return { result, kept }
    })
  } finally {
    await worker.evaluate(() => {
      if (self.fixtureRemoveEntry === undefined) {
        throw new Error('Original directory entry removal was not saved')
      }

      FileSystemDirectoryHandle.prototype.removeEntry = self.fixtureRemoveEntry
      delete self.fixtureRemoveEntry
    })
  }
  assert.deepEqual(observed, { result: { deleted: false }, kept: [[74], [39]] })
}
