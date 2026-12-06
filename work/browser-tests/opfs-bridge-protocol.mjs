import assert from 'node:assert/strict'

export async function verifyStorageProtocol(page) {
  const result = await page.evaluate(async () => {
    const worker = globalThis.opfsWorker
    const request = (type, payload) =>
      new Promise((resolve) => {
        const requestId = worker.requestId++
        const listener = ({ data }) => {
          if (data.requestId !== requestId) return
          worker.removeEventListener('message', listener)
          resolve(data.ok ? data.result : data.error)
        }
        worker.addEventListener('message', listener)
        worker.postMessage({ type, payload, requestId })
      })

    const root = '/protocol-fixture'
    const timestamp = new Date(5000)
    const path = 'Maps'
    const unknown = await request('invalid-test-command')
    const emptyMessage = await new Promise((resolve) => {
      worker.addEventListener('message', ({ data }) => resolve(data.error), {
        once: true,
      })
      worker.postMessage(null)
    })
    const missingRead = await request('read', { root, path })
    const missingDeletion = await request('unlink', { root, path })
    const missingDirectory = await request('write', {
      root,
      path,
      mode: 0o040755,
      timestamp,
    })
    const rootListing = await request('list', { root: '' })
    await request('list', { root })
    const written = await request('write', {
      root,
      path,
      mode: 0o040755,
      timestamp,
    })
    const removed = await request('unlink', { root, path: [path] })
    const afterRemoval = await request('list', { root })
    return {
      unknown,
      emptyMessage,
      errors: [missingRead, missingDeletion, missingDirectory],
      rootListing,
      written,
      removed,
      afterRemoval,
    }
  })

  assert.deepEqual(result, {
    unknown: {
      name: 'Error',
      message: 'unknown OPFS worker message type: invalid-test-command',
    },
    emptyMessage: {
      name: 'Error',
      message: 'unknown OPFS worker message type: undefined',
    },
    errors: Array.from({ length: 3 }, () => ({
      name: 'Error',
      message: 'root "/protocol-fixture" directory not found',
    })),
    rootListing: {},
    written: { written: 0 },
    removed: { deleted: true },
    afterRemoval: {},
  })
}
