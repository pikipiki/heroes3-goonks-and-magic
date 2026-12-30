import { createHash } from 'node:crypto'
import { once } from 'node:events'
import { readFileSync } from 'node:fs'
import { createServer } from 'node:http'

import {
  bundleOfflineWorker,
  stampOfflineWorker,
} from '../../scripts/offline-worker-source.mjs'

import { bundlePagesWorker } from '../../scripts/build-pages-offline-worker.mts'

import type { RequestListener, ServerResponse } from 'node:http'
import type {
  OfflineTestServer,
  OfflineReply,
} from './offline-server-fixture.types.mts'

const worker = bundlePagesWorker()
const baseline = process.env.GOONK_OFFLINE_PREVIOUS_WORKER
const initialWorker = baseline
  ? bundleOfflineWorker(readFileSync(baseline, 'utf8'))
  : worker
const digest = (value: string): string =>
  createHash('sha256').update(value).digest('base64')

export function workerFor(
  version: string,
  files: Record<string, string>,
  htmlVersions: Record<string, string> = {},
): string {
  const entries = Object.entries(files).map(
    ([name, value]): [string, string] => [name, digest(value)],
  )
  const release = {
    id: version,
    files: Object.fromEntries(entries),
    htmlVersions,
  }
  const source = version === 'first' ? initialWorker : worker

  return stampOfflineWorker(source, release)
}

export function sendFile(
  response: ServerResponse,
  name: string,
  { status = 200, body }: OfflineReply = {},
): void {
  response.writeHead(body === undefined ? 404 : status, {
    'Content-Type': name.endsWith('.html') ? 'text/html' : 'text/javascript',
    'Cache-Control': 'no-store',
    'Cross-Origin-Opener-Policy': 'same-origin',
    'Cross-Origin-Embedder-Policy': 'require-corp',
  })
  response.end(body)
}

export async function startServer(
  answer: RequestListener,
): Promise<OfflineTestServer> {
  const server = createServer(answer)
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const boundAddress = server.address()
  if (boundAddress === null || typeof boundAddress !== 'object') {
    throw new Error('Missing local server port')
  }
  return {
    origin: `http://127.0.0.1:${boundAddress.port}`,
    stop: async (): Promise<void> => {
      const closed = once(server, 'close')
      server.close()
      server.closeAllConnections()
      await closed
    },
  }
}
