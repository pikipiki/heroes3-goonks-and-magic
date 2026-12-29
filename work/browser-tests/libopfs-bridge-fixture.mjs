import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { writeFile } from 'node:fs/promises'

export const harnessScript = `
window.WASMFS = false
window.registeredAtExit = []
window.addAtExit = (entry) => window.registeredAtExit.push(entry)
window.LibraryManager = { library: {} }
window.mergeInto = (library, entries) => {
  Object.assign(library, entries)
  window.OPFS = entries.$OPFS
  if (entries.$OPFS__postset) entries.$OPFS__postset()
}
window.PATH = {
  join2: (left, right) => (left.endsWith('/') ? left + right : left + '/' + right),
}
const DIR_MODE = 0o040755
const FILE_MODE = 0o100666
const SYM_MODE = 0o120777
window.resetFakeFs = () => {
  const nodes = new Map([['/saves', { mode: DIR_MODE, mtime: new Date(1000), contents: null }]])
  const lazyInstalled = []
  window.lazyInstalled = lazyInstalled
  window.Module = {
    isLazyAsset: (path) => path.endsWith('.lazy'),
    installLazyAsset: (path, entry) => {
      lazyInstalled.push({ path, hasBlob: Boolean(entry.blob) })
      nodes.set(path, { mode: entry.mode, mtime: entry.timestamp, contents: new Uint8Array() })
    },
  }
  window.FS = {
    isDir: (mode) => (mode & 0o170000) === 0o040000,
    isFile: (mode) => (mode & 0o170000) === 0o100000,
    readdir: (dirPath) => {
      const prefix = dirPath.endsWith('/') ? dirPath : dirPath + '/'
      const names = new Set(['.', '..'])
      for (const candidate of nodes.keys()) {
        if (!candidate.startsWith(prefix)) continue
        const tail = candidate.slice(prefix.length)
        if (!tail.includes('/')) names.add(tail)
      }
      return [...names]
    },
    stat: (path) => {
      const node = nodes.get(path)
      if (!node) throw new Error('ENOENT ' + path)
      return { mode: node.mode, mtime: node.mtime }
    },
    lookupPath: (path) => {
      const node = nodes.get(path)
      if (!node) throw new Error('ENOENT ' + path)
      return { node }
    },
    mkdirTree: (path, mode) => nodes.set(path, { mode: mode || DIR_MODE, mtime: new Date(), contents: null }),
    writeFile: (path, contents) => nodes.set(path, { mode: FILE_MODE, mtime: new Date(), contents }),
    chmod: (path, mode) => { const node = nodes.get(path); if (node) node.mode = mode },
    utime: (path, atime, mtime) => { const node = nodes.get(path); if (node) node.mtime = new Date(mtime) },
    rmdir: (path) => nodes.delete(path),
    unlink: (path) => nodes.delete(path),
    _nodes: nodes,
  }
  window.MEMFS = {
    mount: (mount) => ({
      mount,
      node_ops: {
        mknod: (parent, name, mode) => {
          const full = parent + '/' + name
          const node = {
            path: full,
            mode,
            mtime: new Date(),
            contents: new Uint8Array(),
            stream_ops: {
              write: (stream, buffer) => { stream.node.contents = buffer; return buffer.length },
              close: () => 0,
            },
          }
          nodes.set(full, node)
          return node
        },
        rmdir: (path) => nodes.delete(path),
        symlink: (path) => nodes.set(path, { mode: SYM_MODE, mtime: new Date(), contents: null }),
        unlink: (path) => nodes.delete(path),
        rename: () => 0,
      },
    }),
    getFileDataAsTypedArray: (node) => node.contents || new Uint8Array(),
  }
}
window.resetFakeFs()
`

export async function verifyStorageFailures(page) {
  const result = await page.evaluate(async () => {
    const root = '/rejected-operations'
    const path = '/Saves/kept.sav'
    const missingRoot = root + '/uninitialized'
    const bridge = window.OPFS
    const rejection = (operation) =>
      operation.then(
        () => null,
        (error) => error.message,
      )
    await bridge.opfsList(root)
    await bridge.opfsWrite(root, path, 0, Uint8Array.of(42), 1)
    await bridge.opfsFlush(root)

    const unavailable = await Promise.all([
      rejection(bridge.opfsRead(missingRoot, path, 0, 1)),
      rejection(bridge.opfsFlush(missingRoot)),
      rejection(bridge.opfsUnlink(missingRoot, path)),
    ])
    const invalidWrite = await rejection(
      bridge.opfsWrite(root, '/Saves', 0, Uint8Array.of(1), 1),
    )
    const invalidList = await rejection(bridge.opfsList(root + path))
    const repeatedRemoval = await bridge.opfsUnlink(root, [
      '/Saves/already-missing.sav',
      '/Saves/still-missing.sav',
    ])
    const kept = await bridge.opfsRead(root, path, 0, 1)
    return {
      unavailable,
      invalidWrite,
      invalidList,
      repeatedRemoval,
      kept: [...kept.contents],
    }
  })

  assert.equal(result.unavailable.length, 3)
  for (const error of result.unavailable) {
    assert.match(error, /directory not found/)
  }
  assert.match(result.invalidWrite, /not an entry of requested type/i)
  assert.match(result.invalidList, /not an entry of requested type/i)
  assert.deepEqual(result.repeatedRemoval, { deleted: true })
  assert.deepEqual(result.kept, [42])
}

export async function exerciseFileImport(page) {
  return page.evaluate(async () => {
    const { click } = HTMLInputElement.prototype
    const profiles = []
    let input
    HTMLInputElement.prototype.click = function captureFileChoice() {
      input = this
      profiles.push({
        directory: input.webkitdirectory,
        multiple: input.multiple,
        accept: input.accept,
      })
    }
    const root = '/vcmi-import'
    try {
      window.OPFS.initOPFS(null, root)
      window.OPFS.initOPFS('files', null)
      window.OPFS.initOPFS('files', root)
      const sample = new File([Uint8Array.of(12, 34)], '/import-check.sav')
      Object.defineProperty(sample, 'webkitRelativePath', {
        value: root + '/import-check.sav',
      })
      await input.onchange({ target: { files: [sample] } })
      const transfer = new DataTransfer()
      transfer.items.add(sample)
      await input.onchange({ target: { files: transfer.files } })
      const file = await window.OPFS.opfsRead(root, '/import-check.sav', 0, 2)
      window.OPFS.initOPFS('directory', root)
      await input.onchange({ target: { files: [] } })
      window.OPFS.initOPFS('zip', root)
      let rejectedCount = false
      const report = console.error
      console.error = (...parts) => {
        rejectedCount ||= parts.some((part) =>
          part?.message?.includes('Only one file'),
        )
      }
      try {
        await input.onchange({ target: { files: [] } })
      } finally {
        console.error = report
      }
      return { profiles, file: Array.from(file.contents), rejectedCount }
    } finally {
      HTMLInputElement.prototype.click = click
    }
  })
}

async function readBridgeTrace(page, origin) {
  const result = (await page.coverage.stopJSCoverage()).find(
    ({ url }) => url === origin + '/libopfs.js',
  )
  assert(result, 'No coverage entry for the Emscripten bridge')
  const { source, ...trace } = result
  return {
    ...trace,
    sourceSha256: createHash('sha256').update(source).digest('hex'),
  }
}

export async function writeCoverage(
  page,
  { output, origin, workerCoverage, wasmfs },
) {
  const trace = await readBridgeTrace(page, origin)
  const executedFunctions = trace.functions.filter(({ ranges }) =>
    ranges.some(({ count }) => count > 0),
  ).length
  assert(executedFunctions > 25)
  await writeFile(
    output,
    JSON.stringify(
      {
        ...trace,
        executedFunctions,
        worker: workerCoverage,
        wasmfs,
      },
      null,
      2,
    ),
  )
  return ` (${executedFunctions}/${trace.functions.length} functions executed)`
}

export async function verifyWasmfsBackend(page, origin, source, output) {
  await page.route(origin + '/', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }),
  )
  await page.route(origin + '/libopfs.js', (route) =>
    route.fulfill({ path: source, contentType: 'text/javascript' }),
  )
  if (output) await page.coverage.startJSCoverage()
  await page.goto(origin)
  await page.evaluate(() => {
    window.WASMFS = true
    window.LibraryManager = { library: {} }
    window.mergeInto = (library, definitions) => {
      Object.assign(library, definitions)
      window.fixtureDefinitions = definitions
    }
    window.fixtureBackendCalls = 0
    window._wasmfs_create_opfs_backend = () => {
      window.fixtureBackendCalls++
      return 7168
    }
  })
  await page.addScriptTag({ url: '/libopfs.js' })
  assert.deepEqual(
    await page.evaluate(() => ({
      dependencies: window.fixtureDefinitions.$OPFS__deps,
      backend: window.fixtureDefinitions.$OPFS.createBackend(),
      nativeCalls: window.fixtureBackendCalls,
    })),
    {
      dependencies: ['wasmfs_create_opfs_backend'],
      backend: 7168,
      nativeCalls: 1,
    },
  )
  return output ? readBridgeTrace(page, origin) : undefined
}

export async function readStorageWorker(collector) {
  if (!collector) return undefined

  const { source, ...trace } = (await collector.read()).find(({ source }) =>
    source.includes('OPFS_TIMESTAMPS_FILE'),
  )
  assert(source.includes('OPFS_TIMESTAMPS_FILE'))
  assert(
    trace.functions.some(({ ranges }) => ranges.some(({ count }) => count > 0)),
  )
  return {
    ...trace,
    sourceSha256: createHash('sha256').update(source).digest('hex'),
  }
}
