import assert from 'node:assert/strict'
import { runStorageContractFixture } from './storage-contract-fixture.mts'

const expectedProtocol = {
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
  emptyWrite: { written: 0 },
  emptyRead: { contents: [] },
  written: { written: 0 },
  emptyFile: { written: 0 },
  emptyContents: [],
  removed: { deleted: true },
  afterRemoval: {},
}

const INVALID_REQUESTS = [
  'Invalid OPFS worker payload',
  'Expected an OPFS path or request type',
  'Expected an OPFS batch',
  'Expected an OPFS timestamp',
  'Expected an OPFS size, offset or mode',
  'Expected bytes to write to OPFS',
].map((message) => ({ name: 'Error', message }))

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
    const emptyWrite = await request('pwrite', { root, parts: [] })
    const emptyRead = await request('pread', { root, groups: [] })
    const written = await request('write', {
      root,
      path,
      mode: 0o040755,
      timestamp,
    })
    const emptyFile = await request('pwrite', {
      root,
      parts: [{ path: path + '/empty.sav', offset: 0 }],
      mode: 0o100666,
      timestamp,
    })
    const emptyContents = await request('read', {
      root,
      path: path + '/empty.sav',
    })
    await request('unlink', { root, path: path + '/empty.sav' })
    const removed = await request('unlink', { root, path: [path] })
    const afterRemoval = await request('list', { root })
    return {
      unknown,
      emptyMessage,
      errors: [missingRead, missingDeletion, missingDirectory],
      rootListing,
      emptyWrite,
      emptyRead,
      written,
      emptyFile,
      emptyContents: [...emptyContents.contents],
      removed,
      afterRemoval,
    }
  })

  assert.deepEqual(result, expectedProtocol)
  await verifyInvalidRequests(page)
  await verifyInvalidReplies(page)
}

async function verifyInvalidRequests(page) {
  const result = await runStorageContractFixture(page, async () => {
    const worker = globalThis.opfsWorker
    const request = (type, payload) =>
      new Promise((resolve) => {
        const requestId = worker.requestId++
        const listener = ({ data }) => {
          if (data.requestId === requestId) {
            worker.removeEventListener('message', listener)
            resolve(data.error)
          }
        }
        worker.addEventListener('message', listener)
        worker.postMessage({ type, payload, requestId })
      })
    const root = '/protocol-fixture'
    const path = 'Maps'
    const timestamp = new Date(5000)
    const browserOnly = window.OPFS
      ? await Promise.all([request('mount-files'), request('release-mount')])
      : []
    const invalidPayloads = await Promise.all([
      request('list', 'invalid'),
      request('list', { root: 0 }),
      request('pwrite', { root, parts: null }),
      request('write', { root, path, mode: 0 }),
      request('write', { root, path, timestamp, mode: 'invalid' }),
      request('write', { root, path, timestamp, mode: 0, contents: 'invalid' }),
    ])
    const library = Boolean(window.OPFS)
    return { library, browserOnly, invalidPayloads }
  })

  const excluded = ['mount-files', 'release-mount'].map((type) => ({
    name: 'Error',
    message: 'unknown OPFS worker message type: ' + type,
  }))
  assert.deepEqual(result.browserOnly, result.library ? excluded : [])
  assert.deepEqual(result.invalidPayloads, INVALID_REQUESTS)
}

async function installMalformedWorker(page) {
  await runStorageContractFixture(page, () => {
    const originalWorker = globalThis.opfsWorker
    const responder = new Blob(
      [
        `self.onmessage = ({ data: request }) => {
      if (request.testReply) {
        self.reply = request.testReply;
        return;
      }
      self.postMessage(null);
      self.postMessage({ ...self.reply, requestId: request.requestId });
    };`,
      ],
      { type: 'text/javascript' },
    )
    const url = URL.createObjectURL(responder)
    const fixtureWorker = Object.assign(new Worker(url), { requestId: 0 })
    globalThis.opfsWorker = fixtureWorker
    globalThis.restoreStorageFixture = () => {
      globalThis.opfsWorker = originalWorker
      fixtureWorker.terminate()
      URL.revokeObjectURL(url)
    }
    return { installed: true }
  })
}

async function readMalformedReplies(page) {
  return runStorageContractFixture(page, async () => {
    const library = window.OPFS
    const storage = library ?? (await import('/opfs-worker.js'))
    const targetRoot = '/bridge-fixture'
    const targetPath = '/Maps/test.vmap'
    const cases = [
      [null, () => storage.opfsRead(targetRoot, targetPath, 0, 1)],
      [
        { contents: new Uint8Array(1), read: 1, mode: 0 },
        () => storage.opfsRead(targetRoot, targetPath, 0, 1),
      ],
      [null, () => storage.opfsReadParts(targetRoot, [])],
      [{ contents: ['invalid'] }, () => storage.opfsReadParts(targetRoot, [])],
      [{ written: 'invalid' }, () => storage.opfsWriteParts(targetRoot, [])],
      [null, () => storage.opfsList(targetRoot)],
      [{ [targetPath]: null }, () => storage.opfsList(targetRoot)],
      [
        { [targetPath]: { mode: 0, isDir: false, length: 0 } },
        () => storage.opfsList(targetRoot),
      ],
      [{ deleted: 1 }, () => storage.opfsUnlink(targetRoot, targetPath)],
      [{ flushed: 1 }, () => storage.opfsFlush(targetRoot)],
    ]
    const fixtureWorker = globalThis.opfsWorker
    const errors = []
    if (library) {
      for (const error of [null, { message: 0 }]) {
        fixtureWorker.postMessage({ testReply: { error, ok: false } })
        errors.push(
          await library.opfsRead(targetRoot, targetPath, 0, 1).then(
            () => null,
            (error) => error.message,
          ),
        )
      }
    } else {
      for (const [result, request] of cases) {
        fixtureWorker.postMessage({ testReply: { result, ok: true } })
        errors.push(
          await request().then(
            () => null,
            (error) => error.message,
          ),
        )
      }
      for (const error of ['invalid', { name: '', message: '' }]) {
        fixtureWorker.postMessage({ testReply: { error, ok: false } })
        errors.push(
          await storage.opfsFlush(targetRoot).then(
            () => null,
            (error) => error.name + ': ' + error.message,
          ),
        )
      }
    }
    const isLibrary = Boolean(library)
    return { library: isLibrary, errors }
  })
}

async function verifyInvalidReplies(page) {
  await installMalformedWorker(page)
  try {
    const result = await readMalformedReplies(page)
    const invalid = Array(10).fill('Invalid OPFS worker result')
    const invalidErrors = ['Error: invalid', 'Error: [object Object]']
    const expected = result.library ? ['', ''] : invalid.concat(invalidErrors)
    assert.deepEqual(result.errors, expected)
  } finally {
    await runStorageContractFixture(page, () => {
      globalThis.restoreStorageFixture()
      return { removed: true }
    })
  }
}
