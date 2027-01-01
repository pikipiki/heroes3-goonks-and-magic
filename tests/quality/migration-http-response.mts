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
  if (target !== SITE || !candidate.includes('IncomingMessage')) {
    return original
  }

  if (!original.startsWith(HTTP) || !original.includes(RESPONSE)) {
    return original
  }

  const imports = original.replace(HTTP, CHECKED_HTTP)

  return imports.replace(RESPONSE, RECEIVED + '\n' + VALIDATE)
}
