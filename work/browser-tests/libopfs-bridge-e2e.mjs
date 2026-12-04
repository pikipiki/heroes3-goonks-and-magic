import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'
import { silenceTestAudio } from './silent-audio.mjs'

const origin = 'http://127.0.0.1:8768'
const libopfsSource = fileURLToPath(
  new URL('../vcmi-wasm/lib/html5/libopfs.js', import.meta.url),
)

const harnessScript = `
window.WASMFS = false
window.registeredAtExit = []
window.addAtExit = (entry) => window.registeredAtExit.push(entry)
window.addToLibrary = (entries) => {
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

async function exerciseDirectApi(page) {
  return page.evaluate(async () => {
    const rootDir = await navigator.storage.getDirectory()
    const existingEntries = []
    for await (const [name] of rootDir.entries()) existingEntries.push(name)
    if (existingEntries.length > 0) {
      throw new Error(
        'Expected clean OPFS origin, found: ' + existingEntries.join(','),
      )
    }

    let missingRootThrown = false
    try {
      window.OPFS.mount({ opts: {}, mountpoint: '/saves' })
    } catch {
      missingRootThrown = true
    }

    let uninitializedRootError = null
    try {
      await window.OPFS.opfsWrite(
        '/vcmi-uninit',
        '/sub/a.dat',
        0,
        new Uint8Array([1]),
        1,
      )
    } catch (error) {
      uninitializedRootError = error.message
    }

    await window.OPFS.opfsList('/vcmi-direct')
    await window.OPFS.opfsWrite(
      '/vcmi-direct',
      '/sub/first.dat',
      0,
      new Uint8Array([1, 2, 3, 4]),
      4,
    )
    await window.OPFS.opfsWrite(
      '/vcmi-direct',
      '/sub/second.lazy',
      0,
      new Uint8Array([5, 6]),
      2,
    )
    await window.OPFS.opfsFlush('/vcmi-direct')
    const listedDirect = await window.OPFS.opfsList('/vcmi-direct')
    const readDirect = await window.OPFS.opfsRead(
      '/vcmi-direct',
      '/sub/first.dat',
      1,
      2,
    )
    await window.OPFS.opfsUnlink('/vcmi-direct', '/sub/first.dat')
    await window.OPFS.opfsFlush('/vcmi-direct')
    return {
      missingRootThrown,
      uninitializedRootError,
      readBytes: Array.from(readDirect.contents),
      directKeys: Object.keys(listedDirect).sort(),
    }
  })
}

async function exerciseSyncCycle(page) {
  return page.evaluate(async () => {
    const mount = {
      opts: {
        root: '/vcmi-test',
        folder: '/vcmi-test/saves',
        autoPersist: true,
      },
      mountpoint: '/saves',
    }
    const mounted = window.OPFS.mount(mount)
    const createdNode = mounted.node_ops.mknod(
      '/saves',
      'auto.bin',
      0o100666,
      0,
    )
    const stream = { node: createdNode }
    createdNode.stream_ops.write(
      stream,
      new Uint8Array([9, 8, 7]),
      0,
      3,
      0,
      false,
    )
    createdNode.stream_ops.close(stream)
    mounted.node_ops.rename('/saves/a', '/saves/b')

    const syncOnce = (targetMount, populate) =>
      new Promise((resolve, reject) => {
        window.OPFS.syncfs(targetMount, populate, (err) =>
          err ? reject(err) : resolve(),
        )
      })

    const progressLog = []
    window.OPFS.syncFsOnProgress = (percent, target, path) =>
      progressLog.push({ percent, target, path })
    window.OPFS.syncFsIgnore = (target, kind, path) => path.endsWith('.tmp')

    window.FS.mkdirTree('/saves/nested', 0o040755)
    window.FS.writeFile('/saves/nested/game.sav', new Uint8Array([41, 42, 43]))
    window.FS.writeFile('/saves/nested/skip.tmp', new Uint8Array([99]))
    window.FS.writeFile('/saves/nested/asset.lazy', new Uint8Array([77, 78]))

    await Promise.all([syncOnce(mount, false), syncOnce(mount, false)])
    window.FS.unlink('/saves/nested/game.sav')
    await syncOnce(mount, false)

    window.resetFakeFs()
    const freshMount = {
      opts: {
        root: '/vcmi-test',
        folder: '/vcmi-test/saves',
        autoPersist: false,
      },
      mountpoint: '/saves',
    }
    window.OPFS.mount(freshMount)
    await syncOnce(freshMount, true)
    const populatedPaths = [...window.FS._nodes.keys()].sort()
    const lazyPaths = window.lazyInstalled.map((entry) => entry.path)

    const outsideError = await new Promise((resolve) => {
      window.OPFS.loadRemoteEntry(freshMount, '/elsewhere/x', (err) =>
        resolve(err ? err.message : null),
      )
    })
    window.OPFS.quit()
    return {
      progressCount: progressLog.length,
      populatedPaths,
      lazyPaths,
      outsideError,
      atExit: window.registeredAtExit,
    }
  })
}

async function runLibopfsBridgeCheck() {
  const browser = await chromium.launch({ headless: true })
  try {
    const page = await browser.newPage()
    await silenceTestAudio(page)
    await page.route(origin + '/', (route) =>
      route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }),
    )
    await page.route(origin + '/libopfs.js', (route) =>
      route.fulfill({ path: libopfsSource, contentType: 'text/javascript' }),
    )
    const output = process.env.LIBOPFS_BRIDGE_COVERAGE
    if (output) await page.coverage.startJSCoverage()
    await page.goto(origin)
    await page.addScriptTag({ content: harnessScript })
    await page.addScriptTag({ url: '/libopfs.js' })
    const direct = await exerciseDirectApi(page)
    const synced = await exerciseSyncCycle(page)

    assert.equal(direct.missingRootThrown, true)
    assert(direct.uninitializedRootError.includes('directory not found'))
    assert.deepEqual(direct.readBytes, [2, 3])
    assert(direct.directKeys.some((key) => key.endsWith('/sub/first.dat')))
    assert(synced.progressCount > 0)
    assert(synced.populatedPaths.includes('/saves/auto.bin'))
    assert(synced.populatedPaths.includes('/saves/nested/asset.lazy'))
    assert(!synced.populatedPaths.includes('/saves/nested/game.sav'))
    assert(synced.lazyPaths.includes('/saves/nested/asset.lazy'))
    assert.equal(synced.outsideError, 'path is not in the mount point')
    assert.deepEqual(synced.atExit, ['OPFS.quit();'])

    if (output) {
      const coverage = await page.coverage.stopJSCoverage()
      const result = coverage.find(({ url }) => url === origin + '/libopfs.js')
      const executed = result?.functions.filter(({ ranges }) =>
        ranges.some(({ count }) => count > 0),
      )
      assert(executed?.length > 25)
      const { source, ...ranges } = result
      const sourceSha256 = createHash('sha256').update(source).digest('hex')
      await writeFile(
        output,
        JSON.stringify(
          { ...ranges, executedFunctions: executed.length, sourceSha256 },
          null,
          2,
        ),
      )
      console.log(
        `PASS chromium libopfs bridge (${executed.length}/${result.functions.length} functions executed)`,
      )
    } else {
      console.log('PASS chromium libopfs bridge')
    }
  } finally {
    await browser.close()
  }
}

await runLibopfsBridgeCheck()
