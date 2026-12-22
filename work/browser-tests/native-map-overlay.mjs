import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { Readable } from 'node:stream'

const overlayPrefix = '/assets/native-journey/'
const forwardedHeaders = [
  'accept-ranges',
  'content-range',
  'content-type',
  'cross-origin-embedder-policy',
  'cross-origin-opener-policy',
]

function replaceMaps(manifest, maps) {
  const chunks = new Map()
  for (const [name, bytes] of Object.entries(maps)) {
    const hash = createHash('sha256').update(bytes).digest('hex')
    const entries = manifest.files.filter((file) => file.path === name)
    assert(entries.length, `The published catalogue contains ${name}`)
    const url = `${overlayPrefix}${hash}.bin`
    chunks.set(url, bytes)
    for (const entry of entries)
      Object.assign(entry, {
        size: bytes.length,
        hash,
        chunks: [{ offset: 0, size: bytes.length, hash, url: `.${url}` }],
      })
  }
  return chunks
}

const integrity = (bytes) => createHash('sha256').update(bytes).digest('base64')

function relabelRelease(worker, original, catalogue) {
  const published = `"asset-manifest.json":"${integrity(original)}"`
  assert(worker.includes(published), 'The release lists its catalogue')
  return Buffer.from(
    worker.replace(
      published,
      `"asset-manifest.json":"${integrity(catalogue)}"`,
    ),
  )
}

async function forward(origin, request, response) {
  const { range } = request.headers
  const upstream = await fetch(new URL(request.url, origin), {
    headers: range ? { range } : {},
  })
  const headers = forwardedHeaders
    .filter((name) => upstream.headers.has(name))
    .map((name) => [name, upstream.headers.get(name)])
  response.writeHead(upstream.status, Object.fromEntries(headers))
  if (upstream.body) Readable.fromWeb(upstream.body).pipe(response)
  else response.end()
}

async function download(origin, name) {
  const response = await fetch(`${origin}/${name}`)
  assert(response.ok, `The site publishes ${name}`)
  return Buffer.from(await response.arrayBuffer())
}

async function prepareOverlay(origin, maps) {
  const original = await download(origin, 'asset-manifest.json')
  const worker = await download(origin, 'coi-serviceworker.js')
  const manifest = JSON.parse(original.toString())
  const overlay = replaceMaps(manifest, maps)
  const catalogue = Buffer.from(JSON.stringify(manifest))
  return overlay
    .set('/asset-manifest.json', catalogue)
    .set(
      '/coi-serviceworker.js',
      relabelRelease(worker.toString(), original, catalogue),
    )
}

const contentTypes = { json: 'application/json', js: 'text/javascript' }

export async function serveWithMaps(origin, maps = {}) {
  const overlay = await prepareOverlay(origin, maps)
  const server = createServer((request, response) => {
    const { pathname } = new URL(request.url, origin)
    const replaced = overlay.get(pathname)
    if (!replaced) {
      forward(origin, request, response).catch((error) =>
        response.destroy(error),
      )
      return
    }
    const type = contentTypes[pathname.split('.').at(-1)]
    response.writeHead(200, {
      'content-type': type ?? 'application/octet-stream',
    })
    response.end(replaced)
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  return {
    origin: `http://127.0.0.1:${server.address().port}`,
    close: () => {
      server.closeAllConnections()
      server.close()
    },
  }
}
