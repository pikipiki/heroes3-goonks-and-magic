import nodeFs from 'node:fs'
import nodeOs from 'node:os'
import { createRequire } from 'node:module'
import path from 'node:path'
import { runInNewContext } from 'node:vm'
import { afterEach, expect, it, vi } from 'vitest'

const loadEmittedModule = createRequire(import.meta.url)
const temporaryDirs = []
const originalCwd = process.cwd()
const envKeys = ['GOONK_ENGINE_DIR', 'GOONK_AUDIT_OUTPUT', 'GOONK_TEST_ORIGIN']
const savedEnv = Object.fromEntries(
  envKeys.map((key) => [key, process.env[key]]),
)

function makeTempDir(prefix) {
  const dir = nodeFs.mkdtempSync(path.join(nodeOs.tmpdir(), prefix))

  temporaryDirs.push(dir)

  return dir
}

function writeTreeFile(root, rel, content) {
  const file = path.join(root, rel)

  nodeFs.mkdirSync(path.dirname(file), { recursive: true })
  nodeFs.writeFileSync(
    file,
    typeof content === 'string' || Buffer.isBuffer(content)
      ? content
      : JSON.stringify(content),
  )
}

function createSiteFixture(tmp, withGameData = false, badLoader = false) {
  const loaderBody = badLoader
    ? 'no-fetch-function'
    : 'async function fetchRemotePackage(x){}\n      var fetchPromise;\n'

  writeTreeFile(
    tmp,
    'work/vcmi-wasm/emscripten/html5/vcmiclient.data.js',
    loaderBody,
  )
  writeTreeFile(tmp, 'work/vcmi-wasm/emscripten/html5/vcmiclient.wasm', 'wasm')
  writeTreeFile(tmp, 'work/vcmi-wasm/emscripten/html5/vcmiclient.data', 'data')
  writeTreeFile(tmp, 'work/vcmi-wasm/emscripten/html5/vcmiclient.js', 'js')
  writeTreeFile(tmp, 'work/vcmi-wasm/emscripten/html5/mini-lz4.js', 'lz4')
  writeTreeFile(tmp, 'work/vcmi-wasm/emscripten/html5/dialogs.js', 'dlg')
  writeTreeFile(tmp, 'work/vcmi-wasm/emscripten/html5/dosvcmi.png', 'png')
  writeTreeFile(tmp, 'work/vcmi-wasm/lib/html5/opfs-worker.js', 'worker')
  writeTreeFile(tmp, 'web/app.mjs', "import './dep.mjs';\n")
  writeTreeFile(tmp, 'web/dep.mjs', 'export const dep = 1;\n')
  writeTreeFile(tmp, 'web/style.css', "@import './base.css';\n")
  writeTreeFile(tmp, 'web/base.css', 'body{}\n')
  writeTreeFile(tmp, 'web/hosting-bootstrap.mjs', 'export const boot = 1;\n')
  writeTreeFile(
    tmp,
    'web/hosting-index.html',
    '<html><head></head><body><script type="module" src="./hosting-bootstrap.mjs"></script></body></html>',
  )
  writeTreeFile(
    tmp,
    'web/storage.html',
    '<html><head></head><body><script type="module" src="./web/app.mjs"></script></body></html>',
  )
  writeTreeFile(
    tmp,
    'web/coi-serviceworker.js',
    'const rel = /* OFFLINE_RELEASE */ null;\n',
  )
  writeTreeFile(tmp, 'mod/goonk/mod.json', { name: 'Goonk' })
  writeTreeFile(tmp, 'mod/goonk/dup.json', { name: 'Goonk' })
  writeTreeFile(tmp, 'maps/arena.vmap', 'map-bytes')
  writeTreeFile(tmp, 'maps/readme.txt', 'ignore')

  if (withGameData) {
    writeTreeFile(tmp, 'game-data/manifest.json', { files: [] })
    writeTreeFile(tmp, 'game-data/chunks/mapchunk.bin', 'small-map-bytes')
    writeTreeFile(tmp, 'game-data/chunks/basechunk.bin', 'base-bytes')
  }
}

async function runBuildSite(envPatch = {}) {
  for (const key of envKeys) {
    if (envPatch[key] === undefined) delete process.env[key]
    else process.env[key] = envPatch[key]
  }

  vi.resetModules()
  vi.doMock('node:child_process', () => ({ execFileSync: vi.fn() }))
  vi.doMock('../../generated/web/engine-startup.mjs', () =>
    loadEmittedModule('../../generated/web/engine-startup.mjs'),
  )
  vi.doMock('../../scripts/build-creature-combat-profiles.mjs', () => ({
    buildCreatureCombatProfiles: vi.fn(),
  }))
  vi.doMock('../../scripts/publish-campaign-media.mjs', () => ({
    publishCampaignMedia: vi.fn(),
  }))
  vi.doMock('../../scripts/page.mjs', () => ({
    renderPage: () =>
      '<html><head></head><body><script src="./vcmiclient.data.js"></script><script src="./vcmiclient.js"></script></body></html>',
  }))
  vi.doMock('../../scripts/base-game.mjs', () => ({
    visitBaseGame: (_dir, onChunk) => {
      const files = [
        { path: 'Maps/small.h3m', size: 15, chunks: [{ hash: 'mapchunk' }] },
        { path: 'Maps/arena.vmap', size: 15, chunks: [{ hash: 'mapchunk' }] },
        { path: 'Data/base.lod', size: 10, chunks: [{ hash: 'basechunk' }] },
        { path: 'Data/dup.lod', size: 10, chunks: [{ hash: 'basechunk' }] },
      ]

      for (const item of files) {
        for (const chunk of item.chunks) {
          onChunk(item, chunk, Buffer.from('chunk-data'))
        }
      }

      return { files }
    },
  }))
  await import('../../scripts/build-site.mjs')
}

async function verifyInjectedEngineLoader(auditOut) {
  const loaderFilename = nodeFs
    .readdirSync(auditOut)
    .find((file) => /^vcmiclient\.data\.[a-f0-9]+\.js$/u.test(file))
  const loaderSource = nodeFs.readFileSync(
    path.join(auditOut, loaderFilename),
    'utf8',
  )
  const timeout = vi.fn(AbortSignal.timeout)
  const fetcher = vi.fn(async () => new Response(Uint8Array.of(7, 11)))

  const bytes = await runInNewContext(
    `${loaderSource}\nfetchRemotePackage('fixture.data', 2)`,
    { AbortSignal: { timeout }, fetch: fetcher, Uint8Array },
  )

  expect([...new Uint8Array(bytes)]).toEqual([7, 11])
  expect(timeout).toHaveBeenCalledExactlyOnceWith(90_000)
}

afterEach(() => {
  process.chdir(originalCwd)

  for (const key of envKeys) {
    if (savedEnv[key] === undefined) delete process.env[key]
    else process.env[key] = savedEnv[key]
  }

  vi.resetModules()
  vi.doUnmock('node:child_process')
  vi.doUnmock('../../generated/web/engine-startup.mjs')
  vi.doUnmock('../../scripts/base-game.mjs')
  vi.doUnmock('../../scripts/build-creature-combat-profiles.mjs')
  vi.doUnmock('../../scripts/publish-campaign-media.mjs')
  vi.doUnmock('../../scripts/page.mjs')
  vi.restoreAllMocks()

  while (temporaryDirs.length) {
    nodeFs.rmSync(temporaryDirs.pop(), { recursive: true, force: true })
  }
})

it('covers build-site guards, bundled base game, packs, and audit output paths', async () => {
  const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {})
  const tmp = makeTempDir('goonk-site-')

  process.chdir(tmp)

  await expect(
    runBuildSite({ GOONK_AUDIT_OUTPUT: '/etc/not-allowed' }),
  ).rejects.toThrow(/Audit output must be/)
  await expect(runBuildSite()).rejects.toThrow(/Extraire le moteur/)

  createSiteFixture(tmp, false, true)

  await expect(runBuildSite()).rejects.toThrow(/Unsupported Emscripten/)

  createSiteFixture(tmp, false, false)
  await runBuildSite({ GOONK_TEST_ORIGIN: 'http://127.0.0.1:9999/game.html' })

  expect(nodeFs.existsSync(path.join(tmp, 'dist/coi-serviceworker.js'))).toBe(
    true,
  )

  createSiteFixture(tmp, true, false)
  nodeFs.rmSync(path.join(tmp, 'web/hosting-bootstrap.mjs'))

  const generatedBootstrap = [
    "import { location } from './hosted-game-location.mjs'",
    "import { retry } from './hosting-retry-state.mjs'",
    "import { gate } from './hosting-startup-gate.mjs'",
    'export const boot = location + retry + gate',
  ].join('\n')

  writeTreeFile(tmp, 'generated/web/hosting-bootstrap.mjs', generatedBootstrap)
  writeTreeFile(
    tmp,
    'generated/web/hosted-game-location.mjs',
    'export const location = 1\n',
  )
  writeTreeFile(
    tmp,
    'generated/web/hosting-retry-state.mjs',
    'export const retry = 1\n',
  )

  writeTreeFile(
    tmp,
    'generated/web/hosting-startup-gate.mjs',
    'export const gate = 1\n',
  )

  const auditOut = path.join(nodeOs.tmpdir(), `goonk-audit-${Date.now()}`)

  temporaryDirs.push(auditOut)
  await runBuildSite({
    GOONK_ENGINE_DIR: path.join(tmp, 'work/vcmi-wasm/emscripten/html5'),
    GOONK_AUDIT_OUTPUT: auditOut,
  })

  expect(nodeFs.existsSync(path.join(auditOut, '.nojekyll'))).toBe(true)

  const installedBootstrap = path.join(auditOut, 'hosting-bootstrap.mjs')
  const offlineShell = nodeFs.readFileSync(
    path.join(auditOut, 'coi-serviceworker.js'),
    'utf8',
  )

  expect(nodeFs.readFileSync(installedBootstrap, 'utf8')).toBe(
    generatedBootstrap,
  )
  await expect(import(installedBootstrap)).resolves.toMatchObject({ boot: 3 })
  expect(offlineShell).toContain('"hosted-game-location.mjs":')
  expect(offlineShell).toContain('"hosting-retry-state.mjs":')
  expect(offlineShell).toContain('"hosting-startup-gate.mjs":')

  const hostingHtml = nodeFs.readFileSync(
    path.join(auditOut, 'index.html'),
    'utf8',
  )

  expect(hostingHtml).toContain('name="goonk-hosting-messages-fr"')
  expect(hostingHtml).toContain('name="goonk-hosting-messages-en"')
  expect(hostingHtml).toContain(
    '&quot;hosting.startup.retry&quot;:&quot;Réessayer&quot;',
  )
  expect(hostingHtml).toContain(
    '&quot;hosting.startup.retry&quot;:&quot;Try again&quot;',
  )

  await verifyInjectedEngineLoader(auditOut)

  const catalogue = path.join(auditOut, 'asset-manifest.json')
  const { files } = JSON.parse(nodeFs.readFileSync(catalogue, 'utf8'))
  const arenas = files.filter((file) => file.path === 'Maps/arena.vmap')

  expect(arenas.map(({ size }) => size)).toEqual(['map-bytes'.length])
  expect(files.map((file) => file.path)).toContain('Maps/small.h3m')
  expect(logSpy).toHaveBeenCalled()
})
