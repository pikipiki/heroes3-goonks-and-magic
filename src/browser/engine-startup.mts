import type { EnginePackageOptions } from './engine-startup.types.mjs'

const ENGINE_PACKAGE_TIMEOUT_MS = 90000
const ENGINE_PACKAGE_RETRIES = 1

export async function fetchEnginePackage(
  packageName: string,
  packageSize: number,
  {
    module = globalThis.Module || {},
    fetcher = globalThis.fetch,
    timeoutMs = ENGINE_PACKAGE_TIMEOUT_MS,
    retries = ENGINE_PACKAGE_RETRIES,
  }: EnginePackageOptions = {},
): Promise<ArrayBuffer> {
  let failure: unknown
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      const cache = attempt ? 'reload' : 'default'
      const signal = AbortSignal.timeout(timeoutMs)
      const response = await fetcher(packageName, { signal, cache })
      if (!response.ok) {
        throw new Error(`Engine data: HTTP ${response.status}`)
      }

      const reader = response.body?.getReader()
      if (!reader) {
        throw new Error('Engine data download is incomplete.')
      }

      const total = packageSize
      const chunks: Uint8Array[] = []
      let loaded = 0
      for (;;) {
        const { done, value } = await reader.read()
        if (done) {
          break
        }

        chunks.push(value)
        loaded += value.length
        module.dataFileDownloads ||= {}
        module.dataFileDownloads[packageName] = { loaded, total }
        globalThis.goonkEngineProgress = { loaded, total, attempt }
      }

      if (loaded !== packageSize) {
        throw new Error('Engine data download is incomplete.')
      }

      const bytes = new Uint8Array(loaded)
      let offset = 0
      for (const chunk of chunks) {
        bytes.set(chunk, offset)
        offset += chunk.length
      }

      return bytes.buffer
    } catch (error) {
      failure = error
    }
  }

  globalThis.goonkEngineStartupError = failure
  globalThis.goonkTemporaryBoot?.fail(failure)
  throw failure
}

export function enginePackageLoaderSource(): string {
  const loader = fetchEnginePackage
    .toString()
    .replace('fetchEnginePackage', 'fetchRemotePackage')
  const timeoutDeclaration = `const ENGINE_PACKAGE_TIMEOUT_MS = ${ENGINE_PACKAGE_TIMEOUT_MS};`
  const retriesDeclaration = `const ENGINE_PACKAGE_RETRIES = ${ENGINE_PACKAGE_RETRIES};`

  return `${timeoutDeclaration}\n${retriesDeclaration}\n${loader}\n`
}
