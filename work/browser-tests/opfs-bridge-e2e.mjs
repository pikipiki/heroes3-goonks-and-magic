import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'
import { webkit } from '../../tests/quality/node_modules/playwright/index.mjs'
import { silenceTestAudio } from './silent-audio.mjs'
import { collectWorkerCoverage } from './worker-coverage.mjs'
import {
  startStorageWorkerScript,
  installStorageWorkerBootstrap,
} from './storage-worker-bootstrap.mjs'
import { verifyStorageBoundaries } from './opfs-bridge-worker-cases.mjs'
import { verifyStorageMetadata } from './opfs-bridge-metadata.mjs'
import { verifyStorageMount } from './opfs-bridge-mount-cases.mjs'
import { verifyStorageContention } from './opfs-bridge-contention.mjs'
import { verifyStorageProtocol } from './opfs-bridge-protocol.mjs'
import { verifyStoragePersistedFiles } from './opfs-bridge-persisted-files.mjs'
import { verifyStoragePermissionLoss } from './opfs-bridge-permission-loss.mjs'
import { verifyStorageMetadataRace } from './opfs-bridge-metadata-race.mjs'

const workerPath = fileURLToPath(
  new URL('../vcmi-wasm/lib/html5/opfs-worker.js', import.meta.url),
)

function coverageWithFingerprint({ source, ...coverage }) {
  const sourceSha256 = createHash('sha256').update(source).digest('hex')
  return { ...coverage, sourceSha256 }
}

async function openEmptyStorage(page, collector) {
  await page.evaluate(async () => {
    const rootDirectory = await navigator.storage.getDirectory()
    const existing = []
    for await (const name of rootDirectory.keys()) existing.push(name)
    if (existing.length)
      throw new Error(
        'OPFS characterization requires a disposable empty origin',
      )
    const { opfsList } = await import('/opfs-worker.js')
    globalThis.storageFixtureOpening = opfsList('/bridge-fixture')
  })
  if (collector) await startStorageWorkerScript(page, collector)
  await page.evaluate(() => globalThis.storageFixtureOpening)
}

async function exerciseStorage(page) {
  return page.evaluate(async () => {
    const root = '/bridge-fixture'
    const mapPath = '/Maps/test.vmap'
    const savePath = '/Saves/test.vsgm1'
    const worker = await import('/opfs-worker.js')
    const singleBytes = await worker.opfsWrite(
      root,
      mapPath,
      0,
      Uint8Array.of(12, 34, 56, 78),
      4,
    )
    const splitBytes = await worker.opfsWriteParts(root, [
      {
        path: savePath,
        offset: 0,
        contents: Uint8Array.of(10, 20),
        fileSize: 4,
      },
      {
        path: savePath,
        offset: 2,
        contents: Uint8Array.of(30, 40),
        fileSize: 4,
      },
    ])
    const singleRead = await worker.opfsRead(root, mapPath, 1, 2)
    const groupedReads = await worker.opfsReadParts(root, [
      [
        { path: savePath, offset: 0, length: 1 },
        { path: savePath, offset: 2, length: 2 },
      ],
      [{ path: mapPath, offset: 0, length: 1 }],
    ])
    const flushed = await worker.opfsFlush(root)
    const snapshot = await worker.opfsList(root)
    const files = Object.entries(snapshot)
      .filter(([, entry]) => !entry.isDir)
      .map(([path, entry]) => [path, entry.length])
    await worker.opfsUnlink(root, savePath)
    const remaining = await worker.opfsList(root)
    const missingFile = await worker.opfsRead(root, savePath).then(
      () => false,
      (error) => error.name === 'NotFoundError',
    )
    return {
      singleBytes,
      splitBytes,
      singleRead: [...singleRead.contents],
      groupedReads: groupedReads.map((bytes) => [...bytes]),
      flushed,
      files: files.sort(),
      keptMap: !!remaining[root + mapPath],
      removedSave: !Object.hasOwn(remaining, root + savePath),
      missingFile,
    }
  })
}

const expectedStorage = {
  singleBytes: 4,
  splitBytes: 4,
  singleRead: [34, 56],
  groupedReads: [[10, 30, 40], [12]],
  flushed: { flushed: true },
  files: [
    ['/bridge-fixture/Maps/test.vmap', 4],
    ['/bridge-fixture/Saves/test.vsgm1', 4],
  ],
  keptMap: true,
  removedSave: true,
  missingFile: true,
}

async function verifyBridge(page, browserName, origin) {
  await silenceTestAudio(page)
  await page.route(origin + '/', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }),
  )
  await page.route(origin + '/opfs-worker.js', (route) =>
    route.fulfill({
      path: workerPath,
      contentType: 'text/javascript',
    }),
  )
  const output = browserName === 'chromium' && process.env.OPFS_BRIDGE_COVERAGE
  const workerCoverage = output ? await collectWorkerCoverage(page) : null
  if (output) {
    await installStorageWorkerBootstrap(page)
    await page.coverage.startJSCoverage()
  }
  await page.goto(origin)
  const availability = await page.evaluate(async () => {
    try {
      await navigator.storage.getDirectory()
      return null
    } catch (error) {
      return { name: error.name, message: error.message }
    }
  })
  assert.equal(availability, null, `${browserName} should expose native OPFS`)
  await openEmptyStorage(page, workerCoverage)
  assert.deepEqual(await exerciseStorage(page), expectedStorage)
  await verifyStorageBoundaries(page)
  await verifyStorageMetadata(page)
  await verifyStorageMount(page, true)
  await verifyStorageProtocol(page)
  await verifyStoragePersistedFiles(page)
  if (browserName === 'chromium') {
    await verifyStoragePermissionLoss(page)
    await verifyStorageMetadataRace(page)
    await verifyStorageContention(page)
  }
  if (output) {
    const coverage = await page.coverage.stopJSCoverage()
    const wrapper = coverage.find(
      ({ url }) => url === origin + '/opfs-worker.js',
    )
    assert(
      wrapper?.functions.some(({ ranges }) =>
        ranges.some(({ count }) => count > 0),
      ),
    )
    const worker = (await workerCoverage.read()).find(({ source }) =>
      source.includes('OPFS_TIMESTAMPS_FILE'),
    )
    assert(
      worker?.functions.some(({ ranges }) =>
        ranges.some(({ count }) => count > 0),
      ),
    )
    assert(wrapper.source.includes('opfsSyncWorkerSource'))
    assert(worker.source.includes('OPFS_TIMESTAMPS_FILE'))
    await writeFile(
      output,
      JSON.stringify(
        {
          wrapper: coverageWithFingerprint(wrapper),
          worker: coverageWithFingerprint(worker),
        },
        null,
        2,
      ),
    )
  }
  console.log(
    `PASS ${browserName} OPFS transfer, metadata, targeted deletion and read failure`,
  )
}

async function verifyChromium(origin) {
  const browser = await chromium.launch({ headless: true })
  try {
    await verifyBridge(await browser.newPage(), 'chromium', origin)
  } finally {
    await browser.close()
  }
}

async function verifyWebKit(origin) {
  const profile = await mkdtemp(join(tmpdir(), 'goonk-worker-webkit-'))
  try {
    const context = await webkit.launchPersistentContext(profile, {
      headless: true,
    })
    try {
      await verifyBridge(await context.newPage(), 'webkit', origin)
    } finally {
      await context.close()
    }
  } finally {
    await rm(profile, { recursive: true, force: true })
  }
}

const server = createServer((request, response) =>
  response.writeHead(404).end(),
)
server.listen(0, '127.0.0.1')
await once(server, 'listening')
try {
  const origin = 'http://127.0.0.1:' + server.address().port
  await verifyChromium(origin)
  await verifyWebKit(origin)
} finally {
  server.close()
}
