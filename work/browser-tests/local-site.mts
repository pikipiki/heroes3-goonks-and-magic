import { Agent, createServer, get, IncomingMessage } from 'node:http'
import { once } from 'node:events'
import { pipeline } from 'node:stream/promises'
import { text } from 'node:stream/consumers'

import type { ServerResponse } from 'node:http'
import type { LocalSite, LocalSiteOptions } from './local-site.types.mts'

const agent = new Agent({ keepAlive: true })

async function answer(
  request: IncomingMessage,
  response: ServerResponse,
  { origin, rewritePage }: LocalSiteOptions,
): Promise<void> {
  if (request.url === undefined) {
    throw new Error('Missing local URL')
  }

  const outgoing = get(new URL(request.url, origin), {
    agent,
    headers: { ...request.headers, host: new URL(origin).host },
  })
  const received: unknown[] = await once(outgoing, 'response')
  const [source] = received
  if (!(source instanceof IncomingMessage)) {
    throw new Error('Missing HTTP response')
  }

  if (source.statusCode === undefined) {
    throw new Error('Missing HTTP response status')
  }

  const { pathname } = new URL(request.url, origin)
  if (!rewritePage || pathname !== '/game.html') {
    response.writeHead(source.statusCode, source.headers)
    await pipeline(source, response)

    return
  }

  const page = Buffer.from(rewritePage(await text(source)))
  response.writeHead(source.statusCode, {
    ...source.headers,
    'content-length': page.length,
  })
  response.end(page)
}

export async function openLocalSite(
  options: LocalSiteOptions,
): Promise<LocalSite> {
  let available = true
  let refused = 0
  const server = createServer((request, response) => {
    if (!available) {
      refused += 1
      request.socket.destroy()

      return
    }

    if (request.url === undefined) {
      throw new Error('Missing service URL')
    }

    const { service } = options
    const reply = service?.owns(request.url) ? service.answer : answer
    reply(request, response, options).catch(() => response.destroy())
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const boundAddress = server.address()
  if (boundAddress === null || typeof boundAddress !== 'object') {
    throw new Error('Missing local server port')
  }

  return {
    origin: `http://127.0.0.1:${boundAddress.port}`,
    refused: () => refused,
    cut: () => {
      available = false
      server.closeAllConnections()
    },
    restore: () => {
      available = true
    },
    close: () => {
      server.close()
      server.closeAllConnections()
      agent.destroy()
    },
  }
}
