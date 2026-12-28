import { runInNewContext } from 'node:vm'

import { expect, it } from 'vitest'

import {
  bundleOfflineWorker,
  stampOfflineWorker,
} from '../../scripts/offline-worker-source.mjs'

const WORKER_SOURCE = [
  'const release = /* OFFLINE_RELEASE */ null;',
  'globalThis.workerResult = { release, mime: offlineImageMime("Mods/example.PNG") };',
].join('\n')
const RELEASE = { id: 'release-17', files: {}, htmlVersions: {} }

it('bundles typed dependencies into the classic worker and applies release metadata', () => {
  const bundle: unknown = bundleOfflineWorker(WORKER_SOURCE)

  if (typeof bundle !== 'string') {
    throw Error('The offline worker bundle must be text')
  }

  const stamped: unknown = stampOfflineWorker(bundle, RELEASE)

  if (typeof stamped !== 'string') {
    throw Error('The stamped offline worker must be text')
  }

  const scope: { workerResult?: unknown } = {}

  runInNewContext(stamped, scope)

  expect(scope.workerResult).toEqual({ release: RELEASE, mime: 'image/png' })
})

it('refuses to build a worker with no release marker', () => {
  expect(() => bundleOfflineWorker('globalThis.workerResult = null')).toThrow(
    'The offline worker release marker is missing',
  )
})
