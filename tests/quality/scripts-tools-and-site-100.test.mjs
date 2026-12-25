import crypto from 'node:crypto'
import nodeFs from 'node:fs'
import nodeOs from 'node:os'
import path from 'node:path'
import { afterEach, expect, it, vi } from 'vitest'

const temporaryDirs = []
const originalArgv = process.argv
const originalCwd = process.cwd()
const originalEnvKit = process.env.HEROES_KIT_OUTPUT
const originalEnvPort = process.env.PORT

function makeTempDir(prefix) {
  const dir = nodeFs.mkdtempSync(path.join(nodeOs.tmpdir(), prefix))

  temporaryDirs.push(dir)

  return dir
}

function minimalWasmReturningTwoAndOne() {
  return Uint8Array.from([
    0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00, 0x01, 0x05, 0x01, 0x60,
    0x00, 0x01, 0x7f, 0x02, 0x07, 0x01, 0x01, 0x61, 0x01, 0x62, 0x00, 0x00,
    0x03, 0x03, 0x02, 0x00, 0x00, 0x07, 0x09, 0x02, 0x01, 0x65, 0x00, 0x01,
    0x01, 0x6d, 0x00, 0x02, 0x0a, 0x0b, 0x02, 0x04, 0x00, 0x41, 0x02, 0x0b,
    0x04, 0x00, 0x41, 0x01, 0x0b,
  ])
}

function buildSyntheticDist(root) {
  const dist = path.join(root, 'dist')

  const write = (rel, content) => {
    const file = path.join(dist, rel)

    nodeFs.mkdirSync(path.dirname(file), { recursive: true })
    nodeFs.writeFileSync(file, content)
  }

  const glueName = 'vcmiclient.abcdef1234567890.js'
  const inlineCode = `window.boot=1;mainScriptUrlOrBlob: new URL('./${glueName}');import('./web/dyn.mjs?v=1');`
  const hash =
    'sha256-' + crypto.createHash('sha256').update(inlineCode).digest('base64')
  const csp = `<meta http-equiv="Content-Security-Policy" content="script-src 'self' '${hash}'">`
  const wasmBytes = minimalWasmReturningTwoAndOne()
  const wasmHash = crypto.createHash('sha256').update(wasmBytes).digest('hex')
  const wasmName = 'vcmiclient.abcdef1234567890.wasm'

  write(wasmName, wasmBytes)
  write(
    glueName,
    'Module["_vcmiEraBridgeVersion"] = wasmExports["e"];\nModule["_vcmiWebMemoryVersion"] = wasmExports["m"];\n',
  )
  write(
    'game.html',
    `${csp}<script src="./web/app.mjs"></script><script src="https://example.invalid/x.js"></script><script>${inlineCode}</script>`,
  )
  write('index.html', `${csp}<script>${inlineCode}</script>`)
  write('storage.html', `${csp}<script>${inlineCode}</script>`)

  for (const rel of [
    'web/app.mjs',
    'web/dyn.mjs',
    'web/game-storage.mjs',
    'web/storage-page.mjs',
    'web/storage.css',
    'hosting-bootstrap.mjs',
    'coi-serviceworker.js',
    '.nojekyll',
    'assets/base/one.bin',
    'assets/base/two.bin',
  ]) {
    write(rel, 'ok-bytes')
  }

  const engine = {
    wasm: wasmName,
    sha256: wasmHash,
    mobile: { width: 800, height: 600 },
  }

  write('engine-build.json', JSON.stringify(engine))

  const requiredPaths = [
    'Data/H3bitmap.lod',
    'Data/H3sprite.lod',
    'Data/Heroes3.snd',
    'Mods/wake-of-gods/mod.json',
    'Maps/000-Goonk.vmap',
    'Mods/goonk/Content/Sprites2x/goonk/map-town-v2.png',
    'Mods/goonk/Content/Sprites2x/goonk/town-v2.png',
    'Mods/goonk/Content/Sprites2x/goonk/structure-dwellingLvl1.png',
    'Mods/goonk/Content/Sprites2x/goonk/structure-castle.png',
    'Mods/goonk/Content/Sprites2x/goonk/outline-castle.png',
    'Mods/goonk/Content/Sprites2x/goonk/card-castle.png',
    'Mods/third-upgrades/mod.json',
    'Mods/tum-era/mod.json',
    'Mods/tum-era/content/config/era-bridge-runtime.json',
    'Mods/hero-paths/mod.json',
    'Mods/hero-paths/content/config/hero-paths.json',
  ]
  const files = requiredPaths.map((entry, idx) =>
    idx === 0
      ? { path: entry, chunks: [{ url: './assets/base/two.bin' }] }
      : { path: entry, url: './assets/base/one.bin', chunks: [{}] },
  )

  write(
    'asset-manifest.json',
    JSON.stringify({ requiresImport: false, engine, files }),
  )
}

afterEach(() => {
  process.argv = originalArgv
  process.exitCode = undefined
  process.chdir(originalCwd)

  if (originalEnvKit === undefined) delete process.env.HEROES_KIT_OUTPUT
  else process.env.HEROES_KIT_OUTPUT = originalEnvKit

  if (originalEnvPort === undefined) delete process.env.PORT
  else process.env.PORT = originalEnvPort

  vi.resetModules()
  vi.doUnmock('node:fs')
  vi.doUnmock('node:http')
  vi.doUnmock('../../scripts/era-bridge/audit.mjs')
  vi.doUnmock('../../scripts/era-bridge/runtime-policy.mjs')
  vi.doUnmock('../../scripts/cpp-quality-checks.mjs')
  vi.doUnmock('../../scripts/cpp-coverage-ratchet.mjs')
  vi.doUnmock('../../scripts/build-ui.mjs')
  vi.doUnmock('../../scripts/build-design-system.mjs')
  vi.doUnmock('../../scripts/verify-asset-transports.mjs')
  vi.restoreAllMocks()

  while (temporaryDirs.length) {
    nodeFs.rmSync(temporaryDirs.pop(), { recursive: true, force: true })
  }
})

it('covers era-bridge cli audit, regeneration, cleanup and usage error paths', async () => {
  const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {})
  const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
  const tmp = makeTempDir('goonk-era-cli-')
  const reportOut = path.join(tmp, 'out/report.json')
  const policyOut = path.join(tmp, 'out/policy.json')
  const cfgFile = path.join(tmp, 'unit.cfg')

  nodeFs.writeFileSync(cfgFile, 'RegenerationChance=100\n')

  const runCli = async (args, complete = false, failRename = false) => {
    process.exitCode = undefined
    vi.resetModules()
    vi.doMock('../../scripts/era-bridge/audit.mjs', () => ({
      auditTum: () => ({ completeCompatibility: complete, counts: { ok: 1 } }),
    }))
    vi.doMock('../../scripts/era-bridge/runtime-policy.mjs', () => ({
      compileRegenerationService: () => ({
        policy: { schemaVersion: 1, creatures: { unit: { regen: true } } },
        provenance: { source: cfgFile },
      }),
      mergeRuntimePolicies: (items) => items[items.length - 1],
    }))

    if (failRename) {
      vi.doMock('node:fs', () => ({
        default: {
          ...nodeFs,
          renameSync: () => {
            throw new Error('rename fail')
          },
        },
      }))
    } else {
      vi.doUnmock('node:fs')
    }

    process.argv = [originalArgv[0], 'cli.mjs', ...args]
    await import('../../scripts/era-bridge/cli.mjs')
  }

  await runCli(['audit', tmp, reportOut], false)

  expect(process.exitCode).toBe(2)

  await runCli(['audit', tmp, reportOut], true)

  expect(process.exitCode).toBeUndefined()

  await runCli(['regeneration', cfgFile, 'mod:unit', policyOut])
  await runCli(['regeneration', cfgFile, 'mod:unit', policyOut])

  await expect(
    runCli(['regeneration', cfgFile, 'mod:unit', policyOut], false, true),
  ).rejects.toThrow(/rename fail/)

  await runCli(['unknown'])

  expect(process.exitCode).toBe(1)
  expect(logSpy).toHaveBeenCalled()
  expect(errSpy).toHaveBeenCalled()
})

it('covers check-cpp-quality, check-cpp-coverage, and pack-spell-icons scripts', async () => {
  vi.resetModules()
  vi.doMock('../../scripts/cpp-quality-checks.mjs', () => ({
    runCppQualityGate: () => 0,
  }))
  await import('../../scripts/check-cpp-quality.mjs')

  expect(process.exitCode).toBe(0)

  for (const pass of [true, false]) {
    vi.resetModules()
    vi.doMock('../../scripts/cpp-coverage-ratchet.mjs', () => ({
      runCoverageCheck: () => pass,
    }))
    await import('../../scripts/check-cpp-coverage.mjs')

    expect(process.exitCode).toBe(pass ? 0 : 1)
  }

  const writeSpy = vi.fn()

  vi.resetModules()
  vi.doMock('node:fs', () => ({
    default: {
      readdirSync: () => ['10.png', '2.png', 'readme.txt'],
      readFileSync: () => Buffer.from('png'),
      writeFileSync: writeSpy,
    },
  }))
  await import('../../scripts/pack-spell-icons.mjs')

  expect(writeSpy).toHaveBeenCalledWith(
    expect.any(URL),
    expect.stringContaining('"2":"data:image/png;base64,'),
  )
})

it('covers build-design-system and serve-design-system HTTP routing and defaults', async () => {
  const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {})
  const tmp = makeTempDir('goonk-ds-')

  nodeFs.mkdirSync(path.join(tmp, 'docs/design-prototypes/material3'), {
    recursive: true,
  })
  nodeFs.writeFileSync(
    path.join(tmp, 'docs/design-prototypes/material3/design-system.mjs'),
    'export const ok = 1\n',
  )
  nodeFs.writeFileSync(
    path.join(tmp, 'docs/design-prototypes/material3/design-system.html'),
    '<h1>DS</h1>\n',
  )
  nodeFs.mkdirSync(path.join(tmp, 'web'), { recursive: true })
  nodeFs.writeFileSync(path.join(tmp, 'web/app.js'), 'console.log(1)\n')
  nodeFs.writeFileSync(path.join(tmp, 'web/raw.bin'), 'bin')
  process.chdir(tmp)

  const outDir = path.join(tmp, 'out-ds')

  for (const target of [outDir, undefined]) {
    if (target) process.env.HEROES_KIT_OUTPUT = target
    else delete process.env.HEROES_KIT_OUTPUT

    vi.resetModules()
    vi.doMock('../../scripts/build-ui.mjs', () => ({
      buildUI: vi.fn(async () => {}),
    }))
    await import('../../scripts/build-design-system.mjs')
  }

  expect(nodeFs.existsSync(path.join(outDir, 'design-system.html'))).toBe(true)

  const handlers = []

  const runServer = async (kitOut, portVal) => {
    if (kitOut) process.env.HEROES_KIT_OUTPUT = kitOut
    else delete process.env.HEROES_KIT_OUTPUT

    if (portVal) process.env.PORT = portVal
    else delete process.env.PORT

    vi.resetModules()
    vi.doMock('../../scripts/build-design-system.mjs', () => ({}))
    vi.doMock('node:http', () => ({
      default: {
        createServer: (handler) => {
          handlers.push(handler)

          return { listen: (_port, _host, onListen) => onListen() }
        },
      },
    }))
    await import('../../scripts/serve-design-system.mjs')
  }

  await runServer(outDir, '9123')
  await runServer(undefined, undefined)

  const handler = handlers[0]

  const sendReq = (url) => {
    const res = {
      status: 200,
      headers: {},
      writeHead(code) {
        this.status = code

        return this
      },
      setHeader(key, val) {
        this.headers[key] = val
      },
      end: vi.fn(),
    }

    vi.spyOn(nodeFs, 'createReadStream').mockReturnValueOnce({ pipe: vi.fn() })
    handler({ url }, res)

    return res
  }

  expect(sendReq('/%E0%A4%A').status).toBe(400)
  expect(sendReq('/').headers['Content-Type']).toBe('text/html')
  expect(sendReq('/web/app.js').headers['Content-Type']).toBe('text/javascript')
  expect(sendReq('/web/raw.bin').headers['Content-Type']).toBe(
    'application/octet-stream',
  )
  expect(sendReq('/missing.txt').status).toBe(404)
  expect(sendReq('/../secret').status).toBe(404)
  expect(logSpy).toHaveBeenCalled()
})

it('covers verify-site against a synthetic valid dist bundle', async () => {
  const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {})
  const tmp = makeTempDir('goonk-verify-site-')

  buildSyntheticDist(tmp)
  process.chdir(tmp)

  vi.resetModules()
  vi.doMock('../../scripts/verify-asset-transports.mjs', () => ({
    verifyAssetTransports: () => ({ files: 16, transportBytes: 128 }),
  }))
  await import('../../scripts/verify-site.mjs')

  expect(logSpy).toHaveBeenCalledWith(
    expect.stringContaining('Catalogue vérifié'),
  )

  const manifestFile = path.join(tmp, 'dist/asset-manifest.json')
  const parsed = JSON.parse(nodeFs.readFileSync(manifestFile, 'utf8'))

  delete parsed.files[1].chunks
  nodeFs.writeFileSync(manifestFile, JSON.stringify(parsed))
  vi.resetModules()

  await expect(import('../../scripts/verify-site.mjs')).rejects.toThrow()
})
