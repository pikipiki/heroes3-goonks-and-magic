import { createHash } from 'node:crypto'

const SITE = 'work/browser-tests/local-site.mts'
const HTTP = "import { Agent, createServer, get } from 'node:http'"
const CHECKED_HTTP =
  "import { Agent, createServer, get, IncomingMessage } from 'node:http'"
const RESPONSE = "const [source] = await once(outgoing, 'response')"
const RECEIVED =
  "const received = await once(outgoing, 'response')\nconst [source] = received"
const VALIDATE =
  "if (!(source instanceof IncomingMessage)) { throw new Error('Missing HTTP response') }"

export function httpResponseLayout(
  original: string,
  target: string,
  candidate: string,
): string {
  if (target === PACK_TEST && candidate.includes('asset pack entry')) {
    return packLayout(original)
  }

  if (target === ASSET_CACHE_TEST && candidate.includes('unexpectedBuffer')) {
    return assetCacheLayout(original)
  }

  if (target === DOWNLOAD_FIXTURE && candidate.includes('let filename')) {
    return downloadLayout(original)
  }

  if (target !== SITE || !candidate.includes('IncomingMessage')) {
    return original
  }

  if (!original.startsWith(HTTP) || !original.includes(RESPONSE)) {
    return original
  }

  const imports = original.replace(HTTP, CHECKED_HTTP)

  return imports.replace(RESPONSE, RECEIVED + '\n' + VALIDATE)
}

export const DOWNLOAD_FIXTURE =
  'work/browser-tests/initial-download-fixture.mts'
const DOWNLOAD_DIGEST =
  'ba2550408a94bf83f3c880725f23d8e64b88c21f3a03f86979a3db94a42215fd'
const FILENAME_START = '  const filename ='
const FILENAME_END = '  const allowed ='

function downloadLayout(original: string): string {
  if (createHash('sha256').update(original).digest('hex') !== DOWNLOAD_DIGEST) {
    return original
  }

  const start = original.indexOf(FILENAME_START)
  const boundary = original.indexOf(FILENAME_END, start)
  const branches = [
    'let filename;',
    "if(pathname==='/opfs-worker.js'){filename=join(root, htmlRoot, 'opfs-worker.js')}",
    "else if(pathname==='/dosvcmi.png'){filename=join(root, htmlRoot, 'dosvcmi.png')}",
    "else{filename=resolve(root,'.'+decodeURIComponent(pathname))}",
  ].join('\n')

  const routed =
    original.slice(0, start) + branches + '\n' + original.slice(boundary)
  const checkResponse =
    "if(current===null||current===undefined){throw new Error('Missing transfer response')}"
  const checkUrl =
    "if(request.url===undefined){throw new Error('Missing request URL')}"
  const bindAddress =
    "const boundAddress=server.address();if(boundAddress===null||typeof boundAddress!=='object'){throw new Error('No local port')}"
  const checked = routed
    .replaceAll('      current.', checkResponse + '\n      current.')
    .replace('    const { pathname }', checkUrl + '\n    const { pathname }')
  const listening = "await once(server, 'listening')"

  return checked
    .replace(listening, listening + '\n' + bindAddress)
    .replace('server.address().port', 'boundAddress.port')
}

export const ASSET_CACHE_TEST = 'tests/quality/asset-cache.test.mts'
const CACHE_DIGEST =
  '93cd46b8b69825d622f6bda0a5882d282e7003a551acfca39cd169895a926405'

function assetCacheLayout(original: string): string {
  if (createHash('sha256').update(original).digest('hex') !== CACHE_DIGEST) {
    return original
  }

  const check =
    "import { required } from '../../src/browser/required-value.mts'"
  const reject =
    "function unexpectedBuffer(){throw new Error('Unexpected non-streaming asset read')}"
  const storage = original
    .replace('afterEach(()', check + '\n\nafterEach(()')
    .replace('map.get(key)', "required(map.get(key), 'stored key')")
  const stream = storage
    .replace(
      'function makeStreamResponse',
      reject + '\n\nfunction makeStreamResponse',
    )
    .replace('    body: {', '    arrayBuffer: unexpectedBuffer,\n    body: {')
  const download = stream.replace(
    'ok: true, status: 200 })',
    'ok: true, status: 200, arrayBuffer: unexpectedBuffer })',
  )

  return download.replace(
    'progressEvents.at(-1).percent',
    "required(progressEvents.at(-1), 'last progress').percent",
  )
}

export function lockedResponseLayout(target: string): boolean {
  return LOCKED_RESPONSES.has(target)
}

const PACK_TEST = 'tests/asset-packs.test.mts'
const LOCKED_RESPONSES = new Set([
  DOWNLOAD_FIXTURE,
  ASSET_CACHE_TEST,
  PACK_TEST,
])
const PACK_DIGEST =
  '8e1b063fbc291bcf073a8101a04fe37a0d61010334d3e519693d4f59606ef968'
const PACK_READS = [
  'contents.get(f.path)',
  'files[0]',
  'packs.get(url)',
  'events.at(-1)',
]

function packLayout(original: string): string {
  if (createHash('sha256').update(original).digest('hex') !== PACK_DIGEST) {
    return original
  }

  const check = "import {required} from '../src/browser/required-value.mts'\n"
  let checked = original.replace('const digest=', check + 'const digest=')
  for (const access of PACK_READS) {
    checked = checked.replaceAll(
      access,
      'required(' + access + ",'asset pack entry')",
    )
  }

  const validate =
    "function isIndex(value){return typeof value==='object' && value!==null && !Array.isArray(value)}"
  const lookup =
    "function checkedIndex(value){if(!isIndex(value)){throw new Error('Invalid asset index')}return value}"
  const narrowed = checked.replaceAll(
    'JSON.parse(index)',
    'checkedIndex(JSON.parse(index))',
  )

  return [narrowed, validate, lookup].join('\n')
}
