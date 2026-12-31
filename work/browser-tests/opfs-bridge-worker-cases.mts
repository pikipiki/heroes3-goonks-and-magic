import assert from 'node:assert/strict'

import type { Page } from 'playwright-core'

export async function verifyStorageBoundaries(page: Page): Promise<void> {
  const result = await page.evaluate(async () => {
    const root = '/worker-boundaries'
    const file = '/Saves/boundary.vsgm1'
    const worker = await import('/opfs-worker.js')
    const errorName = (operation: Promise<unknown>): Promise<string | null> =>
      operation.then(
        () => null,
        (error: Error) => error.name,
      )

    const unavailableRoot = await errorName(worker.opfsFlush(root))
    await worker.opfsList(root)
    const emptyFlush = await worker.opfsFlush(root)
    await worker.opfsWrite(root, file, 3, Uint8Array.of(7, 8))
    const extended = await worker.opfsRead(root, file, 0)
    await worker.opfsWrite(root, file, 1, Uint8Array.of(9), 3)
    const truncated = await worker.opfsRead(root, file, 0, 100)
    const beyondEnd = await worker.opfsRead(root, file, 12, 1)
    await worker.opfsWriteParts(root, [{ path: file, offset: 0 }])
    const stillReadable = await worker.opfsReadParts(root, [
      [],
      [{ path: file, offset: 0, length: 3 }],
    ])
    const signedFile = '/Saves/signed.vsgm1'
    const signedSlice = Int8Array.of(12, -128, -1, 0, 127, 13).subarray(1, 5)
    const signedCount = await worker.opfsWrite(root, signedFile, 0, signedSlice)
    const signedRead = await worker.opfsRead(root, signedFile)
    const batchCount = await worker.opfsWriteParts(root, [
      { path: signedFile, offset: 1, contents: Int8Array.of(-2, -3) },
    ])
    const batchRead = await worker.opfsRead(root, signedFile)
    const failures = await Promise.all([
      errorName(worker.opfsWrite(root, '/Saves', 0, Uint8Array.of(1), 1)),
      errorName(worker.opfsWriteParts(root, [{ path: '/Saves', offset: 0 }])),
      errorName(
        worker.opfsReadParts(root, [[{ path: '/missing', offset: 0 }]]),
      ),
      errorName(worker.opfsList(root + file)),
      errorName(worker.opfsUnlink(root, '/missing')),
    ])
    const signedBytes = [...signedRead.contents]
    const batchBytes = [...batchRead.contents]
    return {
      unavailableRoot,
      emptyFlush,
      extended: [...extended.contents],
      truncated: [...truncated.contents],
      beyondEnd: [...beyondEnd.contents],
      stillReadable: stillReadable.map((contents) => [...contents]),
      signedCount,
      signedBytes,
      batchCount,
      batchBytes,
      failures,
    }
  })

  assert.deepEqual(result, {
    unavailableRoot: 'Error',
    emptyFlush: { flushed: true },
    extended: [0, 0, 0, 7, 8],
    truncated: [0, 9, 0],
    beyondEnd: [],
    stillReadable: [[], [0, 9, 0]],
    signedCount: 4,
    signedBytes: [128, 255, 0, 127],
    batchCount: 2,
    batchBytes: [128, 254, 253, 127],
    failures: [
      'TypeMismatchError',
      'TypeMismatchError',
      'NotFoundError',
      'TypeMismatchError',
      'NotFoundError',
    ],
  })
}
