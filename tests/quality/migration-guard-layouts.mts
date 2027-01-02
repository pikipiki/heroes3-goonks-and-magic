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

const MAP_CONTROLS = new Map([
  [
    'tests/era-town-banners.test.mts',
    {
      digest:
        'b79dff1147d9df7028bb5db1d3f2293866204fb763dd3026c46cbc62eea8d5a8',
      start: 21,
      count: 7,
      call: 'checkBannerControls(p)',
      loop: undefined,
    },
  ],
  [
    'tests/era-mithril-replacement.test.mts',
    {
      digest:
        'eaef43cb8d81975ed2df587044e2670c4c9f526b9b5bf1273ac4dfc232cce2bd',
      start: 22,
      count: 10,
      call: 'checkReplacement(p, verifyReport)',
      loop: undefined,
    },
  ],
  [
    'tests/era-mithril-weekly.test.mts',
    {
      digest:
        '4688ecc67bbbaa21b662850c526c3e15c901f83edd1bc27420f82f39caaa1bf4',
      start: 25,
      count: 9,
      call: 'checkWeekly(d)',
      loop: 34,
    },
  ],
  [
    'tests/era-mithril-site-tiles.test.mts',
    {
      digest:
        '598542e244f6006614f956bfe40b278169d25ea5c3902133017aa1ed72168dea',
      start: 24,
      count: 8,
      call: 'checkSiteRewards(p)',
      loop: undefined,
    },
  ],
  [
    'tests/era-mithril-dwelling-levels.test.mts',
    {
      digest:
        'a255a9091de2ff695b4d4d82e56ef9626c208860133d62d96c2032e9f7d23e8b',
      start: 29,
      count: 6,
      call: 'checkDwellingLevels(proof)',
      loop: undefined,
    },
  ],
  [
    'tests/era-mithril-live-levels.test.mts',
    {
      digest:
        '5116f7031c1fbc4dd9029bf515c866927721bd54e824c409c2cc3f3602073f76',
      start: 30,
      count: 6,
      call: 'checkLiveLevels(p)',
      loop: undefined,
    },
  ],
  [
    'tests/era-map-grounded-fliers.test.mts',
    {
      digest:
        '293fbca27d60f4d2a0f1e47ed8b6f2b763b1c6a43ca19b5b4cbae9e2f7960a7d',
      start: 36,
      count: 9,
      call: 'checkFlightControls(proof)',
      loop: undefined,
    },
  ],
  [
    'tests/era-map-level-artifacts.test.mts',
    {
      digest:
        '2f3eb077272908170cf1138f5e6592236d4db7ff3aafd0cc58ab947b7ba4c0ab',
      start: 19,
      count: 5,
      call: 'checkLevelRewards(p)',
      loop: undefined,
    },
  ],
  [
    'tests/era-map-double-artifacts.test.mts',
    {
      digest:
        '5dacc89b8488829681509d0ae788f760a848eb9760ca41360490aa00e2841ae2',
      start: 29,
      count: 9,
      call: 'checkPickupScenarios(p)',
      loop: undefined,
    },
  ],
  [
    'tests/era-map-darkness.test.mts',
    {
      digest:
        '9d976484e0015d06d08b5e2c3d65a3c2c3c7983d7dfc25537f8be68855bb1073',
      start: 18,
      count: 2,
      call: 'checkDarknessControls(p)',
      loop: undefined,
    },
  ],
  [
    'tests/era-map-no-shooting.test.mts',
    {
      digest:
        '2f33b7fa1c4a8ccaba32ad82c09b05c2d1aba1345464541653b34ee2fe0ab80f',
      start: 19,
      count: 3,
      call: 'checkShootingControls(p)',
      loop: undefined,
    },
  ],
  [
    'tests/era-map-grails-native.test.mts',
    {
      digest:
        'f95c3fb87a86dd55a695c811c72575011a22ef67992c734075c51d97c5662852',
      start: 17,
      count: 14,
      call: 'checkGrailReports(proof, sha)',
      loop: undefined,
    },
  ],
  [
    'tests/era-map-inverted-speeds.test.mts',
    {
      digest:
        '640e1e96e4c173fd6429e9b7973dba387db3e75e72e14448e63697dbc341d220',
      start: 42,
      count: 7,
      call: 'checkSpeedControls(proof)',
      loop: undefined,
    },
  ],
  [
    'tests/era-map-extra-dwellings.test.mts',
    {
      digest:
        '7804186293758d6f548ac6871fae74f19bf5100b1b78c72289a53bdd537cfb85',
      start: 51,
      count: 7,
      call: 'checkSaveControls(proof)',
      loop: 45,
    },
  ],
  [
    'tests/era-map-fortless.test.mts',
    {
      digest:
        '726f455457c661d00fb75333a991651975098c8709fd3354b57dd284f448a792',
      start: 30,
      count: 6,
      call: 'checkFortControls(p)',
      loop: undefined,
    },
  ],
])
const INDEX_STEP = /(?:i\+\+|\+\+week)\)/u

const WEEKLY_COMPARISON =
  'assert.deepEqual(windmill.upgraded[week],windmill.baseline[week].map'
const WEEKLY_READS = [
  'const upgraded=windmill.upgraded[week];',
  'const baseline=windmill.baseline[week];',
  'assert.deepEqual(upgraded,baseline.map',
].join('\n')

function mapLayout(source: string, target: string, candidate: string): string {
  const controls = MAP_CONTROLS.get(target)
  if (!controls || !candidate.includes(controls.call)) {
    return source
  }

  const digest = createHash('sha256').update(source).digest('hex')
  if (digest !== controls.digest) {
    return source
  }

  const { start, count, call, loop } = controls
  const lines = source.split('\n').map((line, index) => {
    if (index !== loop) {
      return line
    }

    const block = line.replace(INDEX_STEP, '$&{') + '}'

    return block.replace(WEEKLY_COMPARISON, WEEKLY_READS)
  })

  const body = lines.splice(start, count, call + ';')
  const parameter = call.replace(/^([^(]+)\([pd]\b/u, '$1(proof')
  const statements = body.map((line) => line.replaceAll(/\b[pd]\./gu, 'proof.'))
  lines.push('function ' + parameter + ' {', ...statements, '}')

  return lines.join('\n')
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
