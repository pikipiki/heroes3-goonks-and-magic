import { Agent, createServer, get } from 'node:http'
import { once } from 'node:events'
import { pipeline } from 'node:stream/promises'
import { text } from 'node:stream/consumers'

const agent = new Agent({ keepAlive: true })

async function answer(request, response, { origin, rewritePage }) {
  const outgoing = get(new URL(request.url, origin), {
    agent,
    headers: { ...request.headers, host: new URL(origin).host },
  })
  const [source] = await once(outgoing, 'response')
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

export async function openLocalSite(options) {
  let available = true
  let refused = 0
  const server = createServer((request, response) => {
    if (!available) {
      refused += 1
      request.socket.destroy()
      return
    }
    const { service } = options
    const reply = service?.owns(request.url) ? service.answer : answer
    reply(request, response, options).catch(() => response.destroy())
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  return {
    origin: `http://127.0.0.1:${server.address().port}`,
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
