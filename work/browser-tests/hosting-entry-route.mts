import type { AddressInfo } from 'node:net'
import type { Page } from 'playwright-core'

const LOOPBACK = 'http://127.0.0.1'
const ALL_REQUESTS = '**/*'

export function hostingResource(
  request: URL,
  publication: URL,
  port: number,
): URL | undefined {
  const underRoot = request.pathname.startsWith(publication.pathname)
  if (request.origin !== publication.origin || !underRoot) {
    return undefined
  }

  const local = new URL(LOOPBACK)
  local.port = String(port)
  local.pathname = '/' + request.pathname.slice(publication.pathname.length)
  local.search = request.search

  return local
}

export async function routeHostingEntry(
  page: Page,
  publication: URL,
  address: AddressInfo | string | null,
): Promise<void> {
  if (address === null || typeof address === 'string') {
    throw new Error('Missing local hosting server')
  }

  await page.route(ALL_REQUESTS, async (route) => {
    const request = route.request()
    const local = hostingResource(
      new URL(request.url()),
      publication,
      address.port,
    )
    if (!local || request.method() !== 'GET') {
      await route.abort()

      return
    }

    const response = await page.request.get(local.href, { maxRedirects: 0 })
    try {
      await route.fulfill({ response })
    } finally {
      await response.dispose()
    }
  })
}
