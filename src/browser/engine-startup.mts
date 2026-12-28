import {
  GOONK_ENGINE_PACKAGE_RETRIES,
  GOONK_ENGINE_PACKAGE_TIMEOUT_MS,
} from './engine/download-settings.mjs'

import type { EngineStartupOptions } from './engine-startup.types.mjs'

export async function fetchEnginePackage(
  packageName: string,
  packageSize: number,
  {
    module = globalThis.Module || {},
    fetcher = globalThis.fetch,
    timeoutMs = GOONK_ENGINE_PACKAGE_TIMEOUT_MS,
    retries = GOONK_ENGINE_PACKAGE_RETRIES,
  }: EngineStartupOptions = {},
): Promise<ArrayBuffer> {
  let failure: unknown
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const response = await fetcher(packageName, {
        signal: AbortSignal.timeout(timeoutMs),
        cache: attempt ? 'reload' : 'default',
      })
      if (!response.ok) {
        throw Error(`Engine data: HTTP ${response.status}`)
      }

      const { body } = response
      if (!body) {
        throw new TypeError('Engine data: response body is empty.')
      }

      const chunks: Uint8Array[] = []
      const reader = body.getReader()
      let loaded = 0
      for (;;) {
        const { done, value } = await reader.read()
        if (done) {
          break
        }

        chunks.push(value)
        loaded += value.length
        module.dataFileDownloads ??= {}
        module.dataFileDownloads[packageName] = { loaded, total: packageSize }
        globalThis.goonkEngineProgress = { loaded, total: packageSize, attempt }
      }

      if (loaded !== packageSize) {
        throw Error('Engine data download is incomplete.')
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
