import {
  importScannerLayout,
  lockedImportScanner,
} from './migration-import-scanner.mts'
import { lockedRule, ruleLayout } from './migration-eslint-rules.mts'
import { LOCKED_TESTS, testSections } from './migration-test-sections.mts'
import {
  concealmentLayout,
  lockedConcealment,
} from './migration-concealment.mts'
import { createHash } from 'node:crypto'

import {
  gameFixtureLayout,
  lockedGameFixture,
} from './migration-game-fixtures.mts'
import {
  httpResponseLayout,
  lockedResponseLayout,
} from './migration-http-response.mts'
import {
  visualVerdictLayout,
  lockedVisualLayout,
} from './migration-visual-verdict.mts'
import { karmicReadLayout } from './migration-wog-fixtures.mts'
import { mapLayout } from './migration-map-controls.mts'
import { namedOrderDraft } from './migration-named-orders.mts'
import {
  nativeProbeLayout,
  nativeTestLayout,
  lockedNativeTest,
} from './migration-native-probe.mts'
import {
  eraLookupLayout,
  lockedCampaign,
  registryLayout,
} from './migration-scenarios.mts'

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
  const scanner = importScannerLayout(initial, target)
  const sections = testSections(scanner, target, after)
  const rules = ruleLayout(sections, target)
  const styles = concealmentLayout(rules, target)
  const report = visualVerdictLayout(styles, target)
  const classic = karmicReadLayout(report, target, after)
  const fixture = gameFixtureLayout(classic, target, after)
  const lookup = eraLookupLayout(fixture, target, after)
  const scenarios = mapLayout(lookup, target, after)
  const named = namedOrderDraft(scenarios, target, after)
  const probe = nativeProbeLayout(named, target, after)
  const native = nativeTestLayout(probe, target, after)
  const response = httpResponseLayout(native, target, after)

  const campaign = campaignReadLayout(response, target, after)

  return registryLayout(campaign, target, after)
}

export function lockedLayout(target: string): boolean {
  return (
    lockedImportScanner(target) ||
    LOCKED_TESTS.has(target) ||
    lockedRule(target) ||
    lockedConcealment(target) ||
    lockedVisualLayout(target) ||
    lockedGameFixture(target) ||
    lockedCampaign(target) ||
    lockedResponseLayout(target) ||
    lockedNativeTest(target)
  )
}
