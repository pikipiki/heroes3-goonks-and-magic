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
