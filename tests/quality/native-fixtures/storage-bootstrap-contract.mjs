import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { join } from 'node:path'

const [workspace] = process.argv.slice(2)
const source = join(
  workspace,
  'work/browser-tests/storage-worker-bootstrap.mjs',
)
const { installStorageWorkerBootstrap, startStorageWorkerScript } =
  await import(pathToFileURL(source).href)

class WorkerContract extends EventTarget {
  constructor(source, options) {
    super()
    this.source = source
    this.options = options
    this.sent = []
  }

  postMessage(...message) {
    this.sent.push(message)
  }

  receive(data) {
    this.dispatchEvent(new MessageEvent('message', { data }))
  }
}

async function bootstrap() {
  const page = {
    addInitScript: async (install) => install(),
    evaluate: async (start) => start(),
  }
  await installStorageWorkerBootstrap(page)
  const options = { name: 'storage-contract' }
  const worker = new globalThis.Worker('/fixtures/storage-worker.js', options)
  const url = worker.source
  assert.equal(worker.options, options)
  assert.equal(globalThis.Worker, WorkerContract)
  const code = await (await fetch(url)).text()
  assert.match(code, /importScripts\(data.storageSource\)/)

  const transfer = [new ArrayBuffer(8)]
  worker.postMessage({ request: 'first' }, transfer)
  worker.postMessage({ request: 'second' })
  assert.deepEqual(worker.sent, [])

  const collector = Promise.withResolvers()
  const started = startStorageWorkerScript(page, { ready: collector.promise })
  worker.receive({ storageSourceReady: true })
  assert.deepEqual(worker.sent, [])
  collector.resolve()
  await collector.promise
  assert.deepEqual(worker.sent, [
    [{ storageSource: '/fixtures/storage-worker.js' }],
  ])
  worker.receive({ unrelated: true })
  assert.deepEqual(worker.sent, [
    [{ storageSource: '/fixtures/storage-worker.js' }],
  ])
  worker.receive({ storageSourceReady: true })
  await started
  assert.deepEqual(worker.sent, [
    [{ storageSource: '/fixtures/storage-worker.js' }],
    [{ request: 'first' }, transfer],
    [{ request: 'second' }],
  ])
  worker.receive({ storageSourceReady: true })
  worker.postMessage({ request: 'third' })
  assert.equal(worker.sent.length, 4)
  assert.deepEqual(worker.sent.at(-1), [{ request: 'third' }])
  await assert.rejects(() => fetch(url), TypeError)
}

const initialWorker = Object.getOwnPropertyDescriptor(globalThis, 'Worker')
const initialStart = Object.getOwnPropertyDescriptor(
  globalThis,
  'startTracedStorageWorker',
)
try {
  globalThis.Worker = WorkerContract
  await bootstrap()
} finally {
  for (const [name, descriptor] of [
    ['Worker', initialWorker],
    ['startTracedStorageWorker', initialStart],
  ]) {
    if (descriptor) Object.defineProperty(globalThis, name, descriptor)
    else delete globalThis[name]
  }
}

console.log(
  'Worker initialization, queue order, acknowledgement and cleanup verified.',
)
