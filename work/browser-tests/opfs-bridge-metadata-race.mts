import assert from 'node:assert/strict'

import type { Page, Worker as BrowserTestWorker } from 'playwright-core'
import type { FixtureDirectoryMetadata } from './libopfs-bridge-fixture.types.mts'

async function seedRecoveryFiles(page: Page): Promise<void> {
  await page.evaluate(async () => {
    const disk = await navigator.storage.getDirectory()
    const root = await disk.getDirectoryHandle('metadata-race', {
      create: true,
    })
    const saveFolder = await root.getDirectoryHandle('Saves', { create: true })
    const nodes: Record<string, FixtureDirectoryMetadata> = {}
    for (const name of ['unavailable.sav', 'removed.sav']) {
      const handle = await saveFolder.getFileHandle(name, { create: true })
      const stream = await handle.createWritable()
      await stream.write(Uint8Array.of(73))
      await stream.close()
      nodes['Saves/' + name] = { t: 5000, m: 0o040755, d: true, l: 1 }
    }
    const metadata = await root.getFileHandle('.emscripten-opfs-stats', {
      create: true,
    })
    const stream = await metadata.createWritable()
    await stream.write(JSON.stringify({ nodes }))
    await stream.close()
  })
}

async function pauseMetadataRead(worker: BrowserTestWorker): Promise<void> {
  await worker.evaluate(() => {
    const prototype = FileSystemFileHandle.prototype
    self.fixtureGetFile = prototype.getFile
    self.fixtureReading = Promise.withResolvers<void>()
    self.fixtureResume = Promise.withResolvers<void>()
    prototype.getFile = async function readFixture(...args) {
      if (this.name === 'unavailable.sav') {
        throw new DOMException(
          'Metadata source is unavailable',
          'NotAllowedError',
        )
      }
      if (this.name === 'removed.sav') {
        if (
          self.fixtureReading === undefined ||
          self.fixtureResume === undefined
        ) {
          throw new Error('OPFS metadata replay controls were not installed')
        }

        self.fixtureReading.resolve()
        await self.fixtureResume.promise
      }
      if (self.fixtureGetFile === undefined) {
        throw new Error('Original OPFS getFile was not saved')
      }

      return self.fixtureGetFile.apply(this, args)
    }
  })
}

export async function verifyStorageMetadataRace(page: Page): Promise<void> {
  await seedRecoveryFiles(page)
  const [worker] = page.workers()
  assert(worker, 'Expected one active application worker')
  await pauseMetadataRead(worker)
  await page.evaluate(async () => {
    const bridge = window.OPFS ?? (await import('/opfs-worker.js'))
    globalThis.recoveryListing = bridge.opfsList('/metadata-race')
  })
  await worker.evaluate(() => {
    if (self.fixtureReading === undefined) {
      throw new Error('OPFS metadata reading signal was not installed')
    }

    return self.fixtureReading.promise
  })
  try {
    await page.evaluate(async () => {
      const bridge = window.OPFS ?? (await import('/opfs-worker.js'))
      await bridge.opfsUnlink('/metadata-race', '/Saves/removed.sav')
    })
  } finally {
    await worker.evaluate(() => {
      if (self.fixtureResume === undefined) {
        throw new Error('OPFS metadata resume signal was not installed')
      }

      return self.fixtureResume.resolve()
    })
    await page.evaluate(() => globalThis.recoveryListing)
    await worker.evaluate(() => {
      if (self.fixtureGetFile === undefined) {
        throw new Error('Original OPFS getFile was not saved')
      }

      FileSystemFileHandle.prototype.getFile = self.fixtureGetFile
      delete self.fixtureGetFile
      delete self.fixtureReading
      delete self.fixtureResume
    })
  }
  const result = await page.evaluate(async () => {
    const bridge = window.OPFS ?? (await import('/opfs-worker.js'))
    const root = '/metadata-race'
    const listed = await bridge.opfsList(root)
    const kept = listed[root + '/Saves/unavailable.sav']
    if (kept === undefined) {
      throw new Error('Expected the retained OPFS metadata entry')
    }

    return {
      kept: { length: kept.length, mode: kept.mode, isDir: kept.isDir },
      deleted: !Object.hasOwn(listed, root + '/Saves/removed.sav'),
    }
  })
  assert.deepEqual(result, {
    kept: { length: 1, mode: 0o100755, isDir: false },
    deleted: true,
  })
}
