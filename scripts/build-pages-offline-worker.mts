import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

import { buildSync } from 'esbuild'
import { z } from 'zod'

import type { NotificationWords } from '../src/worker/site.types.mts'

const REPOSITORY = new URL('../', import.meta.url)
const WORKER_SOURCE = new URL('src/worker/coi-serviceworker.mts', REPOSITORY)
const RELEASE_BINDING = 'GOONK_OFFLINE_RELEASE_METADATA'
const WORKER_NOTIFICATION_WORDS = 'GOONK_WORKER_NOTIFICATION_WORDS'
const NOTIFICATION_WORDS_SCHEMA = z.object({
  'workerNotification.title': z.string(),
  'workerNotification.encounter': z.string(),
  'workerNotification.turn': z.string(),
})

function readNotificationWords(locale: 'fr' | 'en'): NotificationWords {
  const path = new URL(`src/i18n/${locale}.json`, REPOSITORY)
  const json: unknown = JSON.parse(readFileSync(path, 'utf8'))
  const words = NOTIFICATION_WORDS_SCHEMA.parse(json)
  const title = words['workerNotification.title']
  const encounter = words['workerNotification.encounter']
  const turn = words['workerNotification.turn']

  return { title, encounter, turn }
}

export function bundlePagesWorker(): string {
  const french = readNotificationWords('fr')
  const english = readNotificationWords('en')
  const translations = JSON.stringify({ fr: french, en: english })
  const { outputFiles } = buildSync({
    entryPoints: [fileURLToPath(WORKER_SOURCE)],
    bundle: true,
    define: { [WORKER_NOTIFICATION_WORDS]: translations },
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
