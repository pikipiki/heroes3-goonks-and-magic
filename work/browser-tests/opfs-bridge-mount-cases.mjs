import assert from 'node:assert/strict'

const mountedFiles = {
  eager: [0, 11, 12, 13, 14],
  lazy: [23],
  absent: null,
  deleted: [null],
  released: [null, null, null],
}

const expectedSnapshot = {
  written: 5,
  contents: [[0, 11, 13, 14], [23], [12], []],
  directory: true,
  length: 5,
  timestamp: 5000,
}

async function exerciseStorageMount(retained) {
  const root = '/mount-fixture'
  const directory = '/Maps'
  const mapPath = directory + '/map.vmap'
  const otherPath = directory + '/other.vmap'
  const worker = globalThis.opfsWorker
  const request = (type, payload) =>
    new Promise((resolve, reject) => {
      const requestId = worker.requestId++
      const listener = ({ data }) => {
        if (data.requestId !== requestId) return
        worker.removeEventListener('message', listener)
        if (data.ok) resolve(data.result)
        else reject(Error(data.error.message))
      }
      worker.addEventListener('message', listener)
      worker.postMessage({ type, payload: { root, ...payload }, requestId })
    })
  await request('list', {})
  const timestamp = new Date(5000)
  await request('write', { path: directory, mode: 0o040755, timestamp })
  const { written } = await request('pwrite', {
    parts: [
      { path: mapPath, offset: 1, contents: Uint8Array.of(11, 12) },
      { path: mapPath, offset: 3, contents: Uint8Array.of(13, 14) },
      { path: otherPath, offset: 0, contents: Uint8Array.of(23) },
    ],
    mode: 0o100666,
    timestamp,
  })
  const { contents } = await request('pread', {
    groups: [
      [
        { path: mapPath, offset: 0, length: 2 },
        { path: mapPath, offset: 3, length: 5 },
      ],
      [
        { path: otherPath, offset: 0 },
        { path: mapPath, offset: 9, length: 1 },
      ],
      [{ path: mapPath, offset: 2, length: 1 }],
      [],
    ],
  })
  const files = [
    { path: mapPath, lazy: false },
    { path: otherPath, lazy: true },
    { path: '/lost' },
  ]
  await request('flush', {})
  const entries = await request('list', { retainFileHandles: retained })
  let mount
  if (retained) {
    const [eager, lazy, absent] = await request('mount-files', { files })
    const lazyBytes = [...new Uint8Array(await lazy.blob.arrayBuffer())]
    const disk = await navigator.storage.getDirectory()
    const mountRoot = await disk.getDirectoryHandle(root.slice(1))
    const maps = await mountRoot.getDirectoryHandle(directory.slice(1))
    await maps.removeEntry(otherPath.slice(directory.length + 1))
    const deleted = await request('mount-files', {
      files: files.slice(1, 2),
    })
    await request('release-mount', {})
    mount = {
      eager: [...eager.contents],
      lazy: lazyBytes,
      absent,
      deleted,
      released: await request('mount-files', { files }),
    }
  }
  return {
    written,
    contents: contents.map((chunk) => [...chunk]),
    directory: entries[root + directory].isDir,
    length: entries[root + mapPath].length,
    timestamp: entries[root + mapPath].timestamp.getTime(),
    mount,
  }
}

export async function verifyStorageMount(page, retainedMount = false) {
  const snapshot = await page.evaluate(exerciseStorageMount, retainedMount)
  assert.deepEqual(snapshot, {
    ...expectedSnapshot,
    mount: retainedMount ? mountedFiles : undefined,
  })
}
