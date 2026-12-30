import assert from 'node:assert/strict'

import type { Page } from 'playwright-core'

async function openFileInSecondWorker(page: Page): Promise<void> {
  await page.evaluate(async () => {
    const root = '/contention-fixture'
    const file = 'locked.bin'
    const bridge = window.OPFS ?? (await import('/opfs-worker.js'))
    await bridge.opfsList(root)
    await bridge.opfsWrite(root, '/' + file, 0, Uint8Array.of(17, 81), 2)

    const source = `
      self.onmessage = async ({ data }) => {
        const storage = await navigator.storage.getDirectory()
        const directory = await storage.getDirectoryHandle(data.root)
        const target = await directory.getFileHandle(data.file)
        const access = await target.createSyncAccessHandle()
        self.onmessage = () => {
          access.close()
          self.postMessage('released')
        }
        self.postMessage('locked')
      }
    `
    const url = URL.createObjectURL(
      new Blob([source], { type: 'text/javascript' }),
    )
    const holder = new Worker(url)
    await new Promise((resolve, reject) => {
      holder.addEventListener('message', resolve, { once: true })
      holder.addEventListener('error', reject, { once: true })
      holder.postMessage({ root: root.slice(1), file })
    })
    URL.revokeObjectURL(url)
    window.fixtureContention = { holder, bridge, root, file }
  })
}

export async function verifyStorageContention(page: Page): Promise<void> {
  await openFileInSecondWorker(page)

  const retry = page.waitForEvent('console', {
    predicate: (message) =>
      message.text().includes('NoModificationAllowedError, retrying'),
    timeout: 5000,
  })
  const reading = page.evaluate(async () => {
    if (window.fixtureContention === undefined) {
      throw new Error('OPFS contention fixture was not installed')
    }

    const { bridge, root, file } = window.fixtureContention
    const result = await bridge.opfsRead(root, '/' + file, 0, 2)
    return [...result.contents]
  })

  try {
    await Promise.race([
      retry,
      reading.then(() =>
        assert.fail('Read finished before the lock was released'),
      ),
    ])
  } finally {
    await page.evaluate(async () => {
      if (window.fixtureContention === undefined) {
        throw new Error('OPFS contention fixture was not installed')
      }

      const { holder } = window.fixtureContention
      await new Promise((resolve) => {
        holder.addEventListener('message', resolve, { once: true })
        holder.postMessage('unlock')
      })
      holder.terminate()
      delete window.fixtureContention
    })
  }
  assert.deepEqual(await reading, [17, 81])
}
