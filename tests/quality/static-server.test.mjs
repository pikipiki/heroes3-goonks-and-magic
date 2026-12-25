import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, expect, it, vi } from 'vitest'

const directory = fileURLToPath(new URL('../../dist', import.meta.url))
const checkout = path.join(directory, 'checkout')
const files = new Map([
  [path.join(directory, 'index.html'), 'public index'],
  [path.join(directory, 'engine.wasm'), '0123456789'],
  [path.join(directory, 'asset.bin'), 'original data'],
  [path.join(directory, 'folder'), null],
  [path.join(checkout, 'generated/web/ui/native-dialog.mjs'), 'export {}'],
])

async function loadServer(options = {}) {
  const existsSync = (file) => files.has(file)

  vi.stubEnv('PORT', options.port)
  vi.stubEnv('BASE_PATH', options.prefix)
  vi.stubEnv('GOONK_TEST_SITE_ROOT', options.root)
  vi.stubEnv('ISOLATION_HEADERS', options.isolation)
  vi.spyOn(console, 'log').mockImplementation(() => {})
  vi.doMock('node:path', () => ({
    ...path,
    default: {
      ...path,
      resolve: (...parts) =>
        parts.at(-1) === 'outside-entry'
          ? path.resolve('another-directory', 'example.txt')
          : path.resolve(...parts),
    },
  }))
  vi.doMock('node:fs', () => ({
    existsSync,
    default: {
      existsSync,
      statSync: (file) => ({
        isFile: () => files.get(file) !== null,
        size: files.get(file)?.length ?? 0,
      }),
      createReadStream: (file, range) => ({
        pipe(response) {
          response.body = range
            ? files.get(file).slice(range.start, range.end + 1)
            : files.get(file)
        },
      }),
    },
  }))

  let handler
  const listen = vi.fn((_port, _host, ready) => ready())

  vi.doMock('node:http', () => ({
    default: {
      createServer(callback) {
        handler = callback

        return { listen }
      },
    },
  }))
  await import('../../work/browser-tests/static-server.mjs')

  return { listen, handler }
}

function request(handler, url, headers = {}) {
  const response = {
    headers: {},
    status: 200,
    writeHead(status, headers = {}) {
      this.status = status
      Object.assign(this.headers, headers)

      return this
    },
    setHeader(name, value) {
      this.headers[name] = value
    },
    end() {},
  }

  handler({ url, headers }, response)

  return response
}

afterEach(() => {
  vi.doUnmock('node:http')
  vi.doUnmock('node:fs')
  vi.doUnmock('node:path')
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
  vi.resetModules()
})

it('serves the default release with isolation and handles paths resolved by the server', async () => {
  const { handler, listen } = await loadServer()

  expect(listen).toHaveBeenCalledWith(8767, '127.0.0.1', expect.any(Function))

  const index = request(handler, '/')

  expect(index.body).toBe('public index')
  expect(index.headers['Content-Type']).toBe('text/html')
  expect(index.headers['Cross-Origin-Opener-Policy']).toBe('same-origin')
  expect(index.headers['Cross-Origin-Embedder-Policy']).toBe('require-corp')
  expect(request(handler, '/outside-entry').status).toBe(403)
  expect(request(handler, '/%').status).toBe(400)
  expect(request(handler, '/missing.json').status).toBe(404)
  expect(request(handler, '/folder').status).toBe(404)
})

it('serves a release prefix and exact byte ranges with optional isolation', async () => {
  const { handler, listen } = await loadServer({
    port: '8769',
    root: directory,
    prefix: '/demo/',
    isolation: '0',
  })

  expect(listen).toHaveBeenCalledWith(8769, '127.0.0.1', expect.any(Function))
  expect(request(handler, '/demo')).toMatchObject({
    status: 302,
    headers: { Location: '/demo/' },
  })
  expect(request(handler, '/asset.bin').status).toBe(404)

  const whole = request(handler, '/demo/asset.bin')

  expect(whole.headers['Content-Type']).toBe('application/octet-stream')
  expect(whole.headers['Cross-Origin-Embedder-Policy']).toBeUndefined()
  expect(whole.body).toBe('original data')
  expect(
    request(handler, '/demo/engine.wasm', { range: 'bytes=2-4' }),
  ).toMatchObject({
    status: 206,
    body: '234',
    headers: { 'Content-Range': 'bytes 2-4/10', 'Content-Length': 3 },
  })
  expect(
    request(handler, '/demo/engine.wasm', { range: 'bytes=7-' }).body,
  ).toBe('789')
  expect(
    request(handler, '/demo/engine.wasm', { range: 'bytes=7-50' }).body,
  ).toBe('789')

  for (const range of [
    'invalid',
    'bytes=9-3',
    'bytes=20-',
    'bytes=99999999999999999999-',
  ]) {
    expect(request(handler, '/demo/engine.wasm', { range })).toMatchObject({
      status: 416,
      headers: { 'Content-Range': 'bytes */10' },
    })
  }
})

it('serves a generated module at its normal URL from a checkout', async () => {
  const { handler } = await loadServer({ root: checkout })
  const response = request(handler, '/web/ui/native-dialog.mjs?shim-prototype')

  expect(response).toMatchObject({
    status: 200,
    body: 'export {}',
    headers: { 'Content-Type': 'text/javascript' },
  })
})
