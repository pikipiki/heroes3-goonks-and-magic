import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'
import { silenceTestAudio } from './silent-audio.mjs'
import { exerciseFileImport, harnessScript } from './libopfs-bridge-fixture.mjs'
import { collectWorkerCoverage } from './worker-coverage.mjs'
import { verifyStorageMetadata } from './opfs-bridge-metadata.mjs'
import { verifyStorageMount } from './opfs-bridge-mount-cases.mjs'

const origin = 'http://127.0.0.1:8768'
const libopfsSource = fileURLToPath(
  new URL('../vcmi-wasm/lib/html5/libopfs.js', import.meta.url),
)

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
    window.FS.mkdirTree('/saves/obsolete', 0o040755)
    window.FS.writeFile('/saves/obsolete.bin', new Uint8Array([33]))
    mounted.node_ops.rmdir('/saves/obsolete')
    mounted.node_ops.unlink('/saves/obsolete.bin')
    mounted.node_ops.symlink('/saves/alias')
    const aliasMode = window.FS.stat('/saves/alias').mode
    const removedLocalPaths =
      !window.FS._nodes.has('/saves/obsolete') &&
      !window.FS._nodes.has('/saves/obsolete.bin')
    mounted.node_ops.unlink('/saves/alias')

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

    return { aliasMode, removedLocalPaths, progressCount: progressLog.length }
  })
}

async function exerciseRestore(page) {
  return page.evaluate(async () => {
    window.resetFakeFs()
    const syncOnce = (mount) =>
      new Promise((resolve, reject) => {
        window.OPFS.syncfs(mount, true, (error) =>
          error ? reject(error) : resolve(),
        )
      })
    const freshMount = {
      opts: {
        root: '/vcmi-test',
        folder: '/vcmi-test/saves',
        autoPersist: false,
      },
      mountpoint: '/saves',
    }
    window.OPFS.mount(freshMount)
    window.FS.mkdirTree('/saves/stale', 0o040755)
    window.FS.writeFile('/saves/stale/old.sav', new Uint8Array([7]))
    await syncOnce(freshMount)
    const removedStale =
      !window.FS._nodes.has('/saves/stale') &&
      !window.FS._nodes.has('/saves/stale/old.sav')
    const originalWrite = window.FS.writeFile
    window.FS.writeFile = (path, ...args) => {
      if (path === '/saves/auto.bin')
        throw new Error('Permission changed before restoring the save')
      return originalWrite(path, ...args)
    }
    window.FS.unlink('/saves/auto.bin')
    let reconcileError
    try {
      await syncOnce(freshMount)
    } catch (error) {
      reconcileError = error.message
    } finally {
      window.FS.writeFile = originalWrite
    }
    await syncOnce(freshMount)
    const populatedPaths = [...window.FS._nodes.keys()].sort()
    const lazyPaths = window.lazyInstalled.map((entry) => entry.path)

    const outsideError = await new Promise((resolve) => {
      window.OPFS.loadRemoteEntry(freshMount, '/elsewhere/x', (err) =>
        resolve(err ? err.message : null),
      )
    })
    return {
      removedStale,
      reconcileError,
      bytes: Array.from(window.FS._nodes.get('/saves/auto.bin').contents),
      populatedPaths,
      lazyPaths,
      outsideError,
      atExit: window.registeredAtExit,
    }
  })
}

async function writeCoverage(page, output, workerCoverage) {
  const { source, ...trace } = (await page.coverage.stopJSCoverage()).find(
    ({ url }) => url === origin + '/libopfs.js',
  )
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
        sourceSha256: createHash('sha256').update(source).digest('hex'),
        worker: workerCoverage,
      },
      null,
      2,
    ),
  )
  return ` (${executedFunctions}/${trace.functions.length} functions executed)`
}

async function readStorageWorker(collector) {
  if (!collector) return undefined

  const { source, ...trace } = (await collector.read()).find(({ url }) =>
    url.startsWith(`blob:${origin}/`),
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
    const collector = output ? await collectWorkerCoverage(page) : null
    if (output) await page.coverage.startJSCoverage()
    await page.goto(origin)
    await page.addScriptTag({ content: harnessScript })
    await page.addScriptTag({ url: '/libopfs.js' })
    if (collector) {
      await page.evaluate(() => {
        window.OPFS.getWorker()
      })
      await collector.ready
    }
    const direct = await exerciseDirectApi(page)
    const synced = await exerciseSyncCycle(page)
    const restored = await exerciseRestore(page)
    const imported = await exerciseFileImport(page)
    await verifyStorageMetadata(page)
    await verifyStorageMount(page)
    assert.deepEqual(imported.file, [12, 34])
    assert.deepEqual(imported.profiles, [
      { directory: false, multiple: true, accept: '' },
      { directory: true, multiple: true, accept: '' },
      { directory: false, multiple: false, accept: '.zip' },
    ])
    assert.equal(imported.rejectedCount, true)

    assert.equal(direct.missingRootThrown, true)
    assert(direct.uninitializedRootError.includes('directory not found'))
    assert.deepEqual(direct.readBytes, [2, 3])
    assert(direct.directKeys.some((key) => key.endsWith('/sub/first.dat')))
    assert.equal(synced.aliasMode, 0o120777)
    assert.equal(synced.removedLocalPaths, true)
    assert.equal(restored.removedStale, true)
    assert.equal(
      restored.reconcileError,
      'Permission changed before restoring the save',
    )
    assert(synced.progressCount > 0)
    assert.deepEqual(restored.bytes, [9, 8, 7])
    assert(restored.populatedPaths.includes('/saves/auto.bin'))
    assert(restored.populatedPaths.includes('/saves/nested/asset.lazy'))
    assert(!restored.populatedPaths.includes('/saves/nested/game.sav'))
    assert(restored.lazyPaths.includes('/saves/nested/asset.lazy'))
    assert.equal(restored.outsideError, 'path is not in the mount point')
    assert.deepEqual(restored.atExit, ['OPFS.quit();'])

    const workerCoverage = await readStorageWorker(collector)
    await page.evaluate(() => window.OPFS.quit())
    const detail = output
      ? await writeCoverage(page, output, workerCoverage)
      : ''
    console.log(`PASS chromium libopfs bridge${detail}`)
  } finally {
    await browser.close()
  }
}

await runLibopfsBridgeCheck()
