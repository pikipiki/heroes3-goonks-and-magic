import { findBrowserModuleFile } from '../../scripts/browser-module-resolution.mts'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { once } from 'node:events'
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { extname, join, resolve, sep } from 'node:path'

import type { IncomingMessage, ServerResponse } from 'node:http'
import type {
  Asset,
  DownloadFixture,
  Transfer,
  TransferRequest,
} from './initial-download-fixture.types.mts'

const htmlRoot = 'work/vcmi-wasm/lib/html5'

const digest = (value: string | Buffer): string =>
  createHash('sha256').update(value).digest('hex')

const data: [Asset, Asset] = [
  {
    path: 'Data/verified.bin',
    url: '/proof-assets/verified',
    bytes: Buffer.alloc(4096, 86),
  },
  {
    path: 'Data/interrupted.bin',
    url: '/proof-assets/interrupted',
    bytes: Buffer.alloc(8192, 73),
  },
]
const engineDigest = digest('fixture-engine-compatibility-id')
const engine = {
  wasm: `vcmiclient.${engineDigest.slice(0, 16)}.wasm`,
  sha256: engineDigest,
}
export const files = data.map(({ path, url, bytes }) => ({
  path,
  url,
  size: bytes.length,
  hash: digest(bytes),
  chunks: [{ offset: 0, size: bytes.length, hash: digest(bytes) }],
}))
const transferClockStep = 2000
const mime: Record<string, string> = {
  '.mjs': 'text/javascript',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.webp': 'image/webp',
}

async function gameShell(source: string): Promise<string> {
  const raw = await readFile(join(source, htmlRoot, 'index.html'), 'utf8')
  const tokens = await readFile(join(source, 'web/ui/tokens.css'), 'utf8')
  const boot = await readFile(join(source, 'web/boot-screen.css'), 'utf8')
  const runtime = `
    <script>
      window.VCMI_WASM_URL = ${JSON.stringify('/' + engine.wasm)};
      let transferTime = 0;
      function nextTransferTime() {
        transferTime += ${transferClockStep};
        return transferTime;
      }
      Object.defineProperty(performance, 'now', { value: nextTransferTime });
    </script>
    <script type="module">
      import {opfsList,opfsRead} from '/opfs-worker.js'
      import '/web/install.mjs'
      const root = '/home/web_user/.local/share/vcmi'
      const paths = ${JSON.stringify(files.map((file) => file.path))}
      async function report(outcome) {
        const entries = await opfsList(root)
        const found = {}
        for (const path of paths) {
          const entry = entries[root+'/'+path]
          if (!entry || entry.isDir) continue
          const {contents} = await opfsRead(root,path,0,entry.length)
          const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256',contents))
          found[path] = {size:entry.length,hash:Array.from(bytes,byte=>byte.toString(16).padStart(2,'0')).join('')}
        }
        const index = JSON.parse(localStorage.getItem('heroes-goonk.asset-index.v1')||'{}')
        await fetch('/qualification/receipt',{method:'POST',body:JSON.stringify({outcome,found,index})})
      }
      window.goonkAssetsReady.then(result => report({result}),error => report({error:error.message}))
    </script>`

  return raw
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace('<body>', '<body data-goonk-boot>')
    .replace(
      '</head>',
      `<link rel="stylesheet" href="/web/loading.css"><style>${tokens}${boot}</style></head>`,
    )
    .replace(
      '<div id="status"></div>',
      '<div id="status" role="status">Loading Heroes Goonk…</div>',
    )
    .replace('</body>', runtime + '</body>')
}

function binary(response: ServerResponse, bytes: Buffer, finish = true): void {
  response.writeHead(200, {
    'Content-Type': 'application/octet-stream',
    'Content-Length': bytes.length,
    'Cache-Control': 'no-store',
  })
  if (finish) response.end(bytes)
}

async function readReceipt(request: IncomingMessage): Promise<unknown> {
  let payload = ''
  for await (const chunk of request) {
    payload += chunk
    assert(payload.length <= 8192)
  }

  return JSON.parse(payload)
}

async function serveFile(
  root: string,
  pathname: string,
  response: ServerResponse,
): Promise<ServerResponse> {
  let filename
  if (pathname === '/opfs-worker.js') {
    filename = join(root, htmlRoot, 'opfs-worker.js')
  } else if (pathname === '/dosvcmi.png') {
    filename = join(root, htmlRoot, 'dosvcmi.png')
  } else {
    filename = resolve(root, '.' + decodeURIComponent(pathname))
  }

  const allowed =
    pathname.startsWith('/web/') && filename.startsWith(join(root, 'web') + sep)
  if (
    allowed ||
    pathname === '/opfs-worker.js' ||
    pathname === '/dosvcmi.png'
  ) {
    const servedFile = allowed
      ? findBrowserModuleFile(root, decodeURIComponent(pathname.slice(1)))
      : filename
    const body = await readFile(servedFile).catch(() => null)
    if (body)
      return response
        .writeHead(200, {
          'Content-Type': mime[extname(filename)] || 'application/octet-stream',
        })
        .end(body)
  }

  return response.writeHead(404).end()
}

function createTransfer(): Transfer {
  let current: ServerResponse | null | undefined
  let interrupted = 0
  const requests: TransferRequest[] = []

  function serve(key: string, response: ServerResponse): ServerResponse | void {
    if (key === data[0].url) {
      requests.push({
        path: key,
        status: 200,
        bytes: data[0].bytes.length,
      })

      return binary(response, data[0].bytes)
    }

    if (key === data[1].url) {
      interrupted++
      if (interrupted === 1) {
        current = response

        return
      }

      if (interrupted === 2) {
        requests.push({ path: key, status: 503, bytes: 0 })

        return response.writeHead(503, { 'Cache-Control': 'no-store' }).end()
      }

      assert.equal(interrupted, 3)
      requests.push({
        path: key,
        status: 200,
        bytes: data[1].bytes.length,
      })
      binary(response, data[1].bytes, false)
      response.write(data[1].bytes.subarray(0, data[1].bytes.length / 2))
      current = response

      return
    }
  }

  return {
    requests,
    serve,
    interruptedRequests: () => interrupted,
    fail() {
      assert.equal(interrupted, 1)
      requests.push({ path: data[1].url, status: 404, bytes: 0 })
      if (current === null || current === undefined) {
        throw new Error('Missing transfer response')
      }

      current.writeHead(404, { 'Cache-Control': 'no-store' }).end()
      current = null
    },
    finish() {
      assert.equal(interrupted, 3)
      if (current === null || current === undefined) {
        throw new Error('Missing transfer response')
      }

      current.end(data[1].bytes.subarray(data[1].bytes.length / 2))
      current = null
    },
  }
}

export async function startFixture(source: string): Promise<DownloadFixture> {
  const root = resolve(source)
  const html = await gameShell(root)
  const receipts: unknown[] = []
  const errors: string[] = []
  const transfer = createTransfer()

  async function handle(
    request: IncomingMessage,
    response: ServerResponse,
  ): Promise<ServerResponse | void> {
    if (request.url === undefined) {
      throw new Error('Missing request URL')
    }

    const { pathname } = new URL(request.url, 'http://localhost')
    if (pathname === '/game.html')
      return response
        .writeHead(200, {
          'Content-Type': 'text/html',
          'Cache-Control': 'no-store',
        })
        .end(html)

    if (pathname === '/asset-manifest.json')
      return response
        .writeHead(200, {
          'Content-Type': 'application/json',
          'Cache-Control': 'no-store',
        })
        .end(JSON.stringify({ engine, files }))

    if (pathname === '/qualification/receipt' && request.method === 'POST') {
      receipts.push(await readReceipt(request))

      return response.writeHead(204).end()
    }

    if (data.some((file) => file.url === pathname))
      return transfer.serve(pathname, response)

    return serveFile(root, pathname, response)
  }

  const server = createServer((request, response) => {
    handle(request, response).catch((error: Error) => {
      errors.push(error.message)
      if (!response.headersSent) response.writeHead(500)

      response.end()
    })
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const boundAddress = server.address()
  if (boundAddress === null || typeof boundAddress !== 'object') {
    throw new Error('No local port')
  }

  return {
    url: `http://127.0.0.1:${boundAddress.port}/game.html`,
    errors,
    requests: transfer.requests,
    receipts,
    interruptedRequests: transfer.interruptedRequests,
    fail: transfer.fail,
    finish: transfer.finish,
    close() {
      server.closeAllConnections()

      return new Promise<void>((complete, reject) =>
        server.close((error) => (error ? reject(error) : complete())),
      )
    },
  }
}
