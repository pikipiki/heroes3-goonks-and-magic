import { createHash } from 'node:crypto'

import { httpResponseLayout } from './migration-http-response.mts'
import { namedOrderDraft } from './migration-named-orders.mts'
import { nativeProbeLayout } from './migration-native-probe.mts'

const CAMPAIGN_TEST = 'tests/era-original-campaigns.test.mts'
const CAMPAIGN_DIGEST =
  '27a469471bf5a7e3b7aa9a07ee80c3fa364cb7544d373670dcd0306d7676809c'
const PARSER = "from '../scripts/era-bridge/campaigns/parser.mjs';"
const READ_HELPER =
  "import { required } from '../src/browser/required-value.mts';"
const PREVIOUS = 'all[index - 1].firstOccurrence'
const GUARDED_PREVIOUS =
  "required(all[index - 1], 'previous source').firstOccurrence"
const CHECKSUM = 'bytes[directory + 16] ^= 1;'
const GUARDED_CHECKSUM = [
  'const checksumOffset = directory + 16;',
  "if (bytes[checksumOffset] === undefined) { throw new Error('Missing checksum byte') }",
  'bytes[checksumOffset] ^= 1;',
].join('\n')

export function campaignReadLayout(
  original: string,
  target: string,
  candidate: string,
): string {
  if (target !== CAMPAIGN_TEST || !candidate.includes('checksumOffset')) {
    return original
  }

  const digest = createHash('sha256').update(original).digest('hex')
  if (digest !== CAMPAIGN_DIGEST) {
    return original
  }

  const imports = original.replace(PARSER, PARSER + '\n' + READ_HELPER)
  const ordered = imports.replaceAll(PREVIOUS, GUARDED_PREVIOUS)

  return ordered.replace(CHECKSUM, GUARDED_CHECKSUM)
}

export function guardedSourceLayout(
  initial: string,
  target: string,
  after: string,
): string {
  const named = namedOrderDraft(initial, target, after)
  const probe = nativeProbeLayout(named, target, after)
  const response = httpResponseLayout(probe, target, after)

  return campaignReadLayout(response, target, after)
}
