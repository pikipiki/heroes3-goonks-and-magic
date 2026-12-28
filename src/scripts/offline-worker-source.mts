import { fileURLToPath } from 'node:url'

import { buildSync } from 'esbuild'

import type { OfflineWorkerRelease } from './offline-worker-source.types.mts'

const MODULE_ROOT = fileURLToPath(new URL('..', import.meta.url))
const RELEASE_PLACEHOLDER = '/* OFFLINE_RELEASE */ null'
const RELEASE_BINDING = 'GOONK_OFFLINE_RELEASE_METADATA'
const WORKER_IMPORTS = [
  "import { hasExpectedOfflineHtmlRelease } from './src/browser/offline-html-release.mts'",
  "import { offlineImageMime } from './src/browser/offline-image-mime.mts'",
].join('\n')

export function bundleOfflineWorker(source: string): string {
  const body = source.replace(RELEASE_PLACEHOLDER, RELEASE_BINDING)
  const { outputFiles } = buildSync({
    stdin: {
      contents: WORKER_IMPORTS + '\n' + body,
      resolveDir: MODULE_ROOT,
      sourcefile: 'coi-serviceworker.js',
    },
    bundle: true,
    format: 'iife',
    legalComments: 'inline',
    treeShaking: false,
    write: false,
  })
  const worker = outputFiles.map((file) => file.text).join('')

  if (!worker.includes(RELEASE_BINDING)) {
    throw Error('The offline worker release marker is missing')
  }

  return worker
}

export function stampOfflineWorker(
  worker: string,
  release: OfflineWorkerRelease,
): string {
  const releaseJson = JSON.stringify(release)
  const stampedWorker = worker.replace(RELEASE_BINDING, () => releaseJson)

  return stampedWorker
}
