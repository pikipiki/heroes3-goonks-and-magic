import { createHash } from 'node:crypto'
import { sameErasedModule } from './check-erased-module.mts'

const STORAGE_TEST = 'work/browser-tests/storage-state-compare.mts'
const HELPER = 'work/browser-tests/storage-captures.mts'
const IMPORT = "import { describeCaptures } from './storage-captures.mts'\n"
const DEFINITION = 'function describeCaptures('
const NEXT = 'async function sample('
const CAPTURE_SHA256 =
  '59037f7fba02bb8d3925c3f55485478438eb7572adc5a8a2bd14993d2ea8a5c3'

export function readStorageCaptures(
  destination: string,
  added: ReadonlyMap<string, string>,
  read: (path: string) => string,
): string | undefined {
  if (destination !== STORAGE_TEST || added.get(HELPER) !== 'A') {
    return undefined
  }

  return read(HELPER)
}

export function storageCaptureBaseline(
  source: string,
  helper: string | undefined,
): string {
  if (helper === undefined) {
    return source
  }

  const start = source.indexOf(DEFINITION)
  const finish = source.indexOf(NEXT, start)
  const definition = source.slice(start, finish).trim()
  const digest = createHash('sha256').update(definition).digest('hex')

  if (digest !== CAPTURE_SHA256) {
    return source
  }

  if (!sameErasedModule('export ' + definition, helper)) {
    return source
  }

  return IMPORT + source.slice(0, start) + source.slice(finish)
}
