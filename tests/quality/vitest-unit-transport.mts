import { dirname, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { afterAll, expect } from 'vitest'

const webDirectory = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../../web',
)
const browserWebDirectory = new URL('http://localhost:3000/web/')
const unexpectedRequests: Array<string> = []
const optionalCatalogues = [
  'i18n-aliases.json',
  'i18n-dictionary.json',
  'scenario-previews.json',
]

globalThis.fetch = async (resource, options) => {
  const url = new URL(
    resource instanceof Request ? resource.url : String(resource),
    browserWebDirectory,
  )
  const method =
    options?.method ?? (resource instanceof Request ? resource.method : 'GET')
  if (method === 'GET') {
    for (const filename of optionalCatalogues) {
      const localFile = pathToFileURL(resolve(webDirectory, filename))
      const browserFile = new URL(filename, browserWebDirectory)
      if (
        (url.protocol === 'file:' && url.pathname === localFile.pathname) ||
        (url.origin === browserFile.origin &&
          url.pathname === browserFile.pathname)
      ) {
        return filename.startsWith('i18n-')
          ? Response.json({})
          : new Response(null, { status: 503 })
      }
    }
  }
  const request = `${method} ${url.origin}${url.pathname}`
  unexpectedRequests.push(request)
  throw new Error(`Missing HTTP mock for ${request}`)
}

afterAll(() => {
  expect(unexpectedRequests, 'HTTP requests must be mocked in Vitest').toEqual(
    [],
  )
})

if (typeof document !== 'undefined') await import('./vitest-touch-surface.mjs')
