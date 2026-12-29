import crypto from 'node:crypto'
import nodeFs from 'node:fs'
import nodeOs from 'node:os'
import path from 'node:path'
import { afterEach, expect, it, vi } from 'vitest'

const temporaryDirs = []
const savedEnv = {
  GOONK_ENGINE_DIR: process.env.GOONK_ENGINE_DIR,
  PORT: process.env.PORT,
}

function makeTempDir(prefix) {
  const dir = nodeFs.mkdtempSync(path.join(nodeOs.tmpdir(), prefix))

  temporaryDirs.push(dir)

  return dir
}

function makeResponse() {
  return {
    statusCode: 200,
    headers: {},
    body: null,
    setHeader(key, value) {
      this.headers[key] = value
    },
    end(payload = '') {
      this.body = payload

      return this
    },
  }
}

function usesFakeDataFile(target) {
  const isLegacyData =
    target.includes('vcmi/data-ok.txt') || target.includes('vcmi/legacy.txt')

  const generated = target.endsWith('/generated/web/preview-module.mjs')
  const direct = target.endsWith('/web/direct-preview.mjs')

  const previewModule = generated || direct

  return isLegacyData || previewModule
}

async function mountPreviewServer(config) {
  const { engineEnv, portEnv, fakeDataFile, state, handlers } = config

  if (engineEnv) process.env.GOONK_ENGINE_DIR = engineEnv
  else delete process.env.GOONK_ENGINE_DIR

  if (portEnv) process.env.PORT = portEnv
  else delete process.env.PORT

  vi.resetModules()
  vi.doMock('node:fs', () => ({
    readFileSync: nodeFs.readFileSync,
    default: {
      ...nodeFs,
      cpSync: vi.fn(),
      existsSync: (target) => {
        const text = String(target)

        if (text.endsWith('exchange-review.html')) return state.exchangeExists

        if (text.endsWith('/mod/goonk') && state.skipOneMod) return false

        if (text.endsWith('vcmiclient.wasm') && state.hideWasmCheck)
          return false

        if (usesFakeDataFile(text)) {
          return true
        }

        return nodeFs.existsSync(target)
      },
      statSync: (target) => {
        const text = String(target)

        if (usesFakeDataFile(text)) {
          return nodeFs.statSync(fakeDataFile)
        }

        return nodeFs.statSync(target)
      },
      readFileSync: (target, encoding) => {
        const text = String(target)

        if (text.endsWith('exchange-review.html')) return '<h1>Review</h1>'

        return nodeFs.readFileSync(target, encoding)
      },
      createReadStream: () => ({ pipe: vi.fn() }),
    },
  }))
  vi.doMock('node:http', () => ({
    default: {
      createServer: (handler) => {
        handlers.push(handler)

        return { listen: (_port, _host, onListen) => onListen() }
      },
    },
  }))
  vi.doMock('../../scripts/assets.mjs', () => ({
    makeManifest: () => ({ files: [{ path: 'Data/a.lod' }] }),
    describeFile: () => ({
      hash: state.hashMatches ? 'goodhash' : 'otherhash',
    }),
  }))
  vi.doMock('../../scripts/page.mts', () => ({
    renderPage: () =>
      '<script src="vcmiclient.wasm"></script><script src="vcmiclient.data"></script>',
  }))
  await import('../../work/browser-tests/server.mjs')
}

afterEach(() => {
  for (const [key, val] of Object.entries(savedEnv)) {
    if (val === undefined) delete process.env[key]
    else process.env[key] = val
  }

  vi.resetModules()
  vi.doUnmock('node:fs')
  vi.doUnmock('node:http')
  vi.doUnmock('../../scripts/assets.mjs')
  vi.doUnmock('../../scripts/page.mts')
  vi.restoreAllMocks()

  while (temporaryDirs.length) {
    nodeFs.rmSync(temporaryDirs.pop(), { recursive: true, force: true })
  }
})

function expectPreviewModules(call) {
  expect(call('/web/mobile.mjs', { method: 'HEAD' }).statusCode).toBe(200)
  expect(call('/web/preview-module.mjs', { method: 'HEAD' })).toMatchObject({
    statusCode: 200,
    headers: {
      'Content-Length': 10,
      'Content-Type': 'text/javascript',
    },
  })
  expect(call('/web/direct-preview.mjs', { method: 'HEAD' })).toMatchObject({
    statusCode: 200,
    headers: {
      'Content-Length': 10,
      'Content-Type': 'text/javascript',
    },
  })
  expect(call('/web/missing-module.mjs').statusCode).toBe(404)
  expect(call('/coi-serviceworker.js', { method: 'HEAD' }).statusCode).toBe(200)

  const worker = call('/coi-serviceworker.js')

  expect(worker.body).toContain('goonk.turn-started.v1')
  expect(worker.body).not.toContain('GOONK_OFFLINE_RELEASE_METADATA')
}

it('covers preview server engine hashing, manifests, static routes, ranges, and error codes', async () => {
  const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {})
  const engineDir = makeTempDir('goonk-srv-engine-')
  const wasmBytes = Buffer.from('0123456789abcdef')
  const wasmShort = crypto
    .createHash('sha256')
    .update(wasmBytes)
    .digest('hex')
    .slice(0, 16)

  nodeFs.writeFileSync(path.join(engineDir, 'vcmiclient.wasm'), wasmBytes)
  nodeFs.writeFileSync(path.join(engineDir, 'vcmiclient.js'), 'js-code')
  nodeFs.writeFileSync(path.join(engineDir, 'vcmiclient.bin'), 'raw-bin')

  const fakeDataFile = path.join(engineDir, 'fake-data.txt')

  nodeFs.writeFileSync(fakeDataFile, 'abcdefghij')

  const state = {
    exchangeExists: true,
    hashMatches: true,
    skipOneMod: false,
    hideWasmCheck: false,
  }
  const handlers = []

  await mountPreviewServer({
    engineEnv: engineDir,
    portEnv: '9001',
    fakeDataFile,
    state,
    handlers,
  })

  const call = (url, { method = 'GET', headers = {} } = {}) => {
    const res = makeResponse()

    handlers[0]({ url, method, headers }, res)

    return res
  }

  expect(call('/exchange-review').body).toBe('<h1>Review</h1>')

  state.exchangeExists = false

  expect(call('/exchange-review').statusCode).toBe(404)

  const home = call('/')

  expect(home.body).toContain(`vcmiclient.${wasmShort}.wasm`)
  expect(home.body).toContain('vcmiclient.data')
  expect(call('/game.html').statusCode).toBe(200)
  expect(JSON.parse(call('/asset-manifest.json').body).engine.wasm).toBe(
    `vcmiclient.${wasmShort}.wasm`,
  )
  expect(JSON.parse(call('/test-manifest').body)).toEqual(['Data/a.lod'])
  expect(call('/%E0%A4%A').statusCode).toBe(400)
  expect(call('/../etc/passwd').statusCode).toBe(404)
  expect(call('/missing-file.js').statusCode).toBe(404)
  expect(call(`/vcmiclient.${wasmShort}.wasm`).headers['Content-Type']).toBe(
    'application/wasm',
  )
  expect(call('/vcmiclient.bin').headers['Content-Type']).toBe(
    'application/octet-stream',
  )

  expectPreviewModules(call)

  expect(call('/test-data/legacy.txt').statusCode).toBe(200)
  expect(
    call('/assets/data/goodhash/data-ok.txt').headers['Cache-Control'],
  ).toContain('immutable')

  state.hashMatches = false

  expect(call('/assets/data/goodhash/data-ok.txt').statusCode).toBe(409)
  expect(
    call('/vcmiclient.js', { headers: { range: 'bytes=0-3' } }).statusCode,
  ).toBe(206)
  expect(
    call('/vcmiclient.js', { headers: { range: 'bytes=2-' } }).statusCode,
  ).toBe(206)
  expect(
    call('/vcmiclient.js', { headers: { range: 'bytes=99-100' } }).statusCode,
  ).toBe(416)
})

it('covers preview server fallback engine hashing and default environment values', async () => {
  const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {})
  const engineDir = makeTempDir('goonk-srv-fallback-')

  nodeFs.writeFileSync(path.join(engineDir, 'vcmiclient.wasm'), 'wasm-bytes')

  const fakeDataFile = path.join(engineDir, 'fake-data.txt')

  nodeFs.writeFileSync(fakeDataFile, 'abcdefghij')

  const state = {
    exchangeExists: false,
    hashMatches: true,
    skipOneMod: true,
    hideWasmCheck: true,
  }
  const handlers = []

  await mountPreviewServer({
    engineEnv: engineDir,
    portEnv: undefined,
    fakeDataFile,
    state,
    handlers,
  })

  const fallbackRes = makeResponse()

  handlers[0](
    { url: '/asset-manifest.json', method: 'GET', headers: {} },
    fallbackRes,
  )

  expect(fallbackRes.statusCode).toBe(200)

  await mountPreviewServer({
    engineEnv: undefined,
    portEnv: undefined,
    fakeDataFile,
    state,
    handlers,
  })

  expect(logSpy).toHaveBeenCalled()
})
