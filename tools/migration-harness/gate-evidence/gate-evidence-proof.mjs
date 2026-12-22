import {
  keys,
  natural,
  digest,
  ensure,
  indexed,
  sameKeys,
  list,
  revision,
  MAX_REPORT_BYTES,
  hash,
  decodeReport,
} from './gate-evidence-common.mjs'
import { visualIdentity, visualTuple } from './gate-evidence-policy.mjs'

const RESOURCE_FIELDS = [
  'listeners',
  'timers',
  'observers',
  'subscriptions',
  'resources',
]
export function checkVisual(actual, expected) {
  keys(
    actual,
    [
      ...visualIdentity,
      'comparedPixels',
      'differentPixels',
      'referenceSha256',
      'candidateSha256',
      'checks',
    ],
    'visual proof',
  )
  ensure(
    visualTuple(actual) === visualTuple(expected),
    'visual case tuple mismatch',
  )
  natural(actual.comparedPixels, 'compared pixels', 1)
  ensure(
    actual.comparedPixels === expected.comparedPixels,
    'comparison extent changed',
  )
  natural(actual.differentPixels, 'different pixels', 0, actual.comparedPixels)
  ensure(
    actual.differentPixels <= expected.maxDifferentPixels,
    'visual threshold exceeded',
  )
  digest(actual.referenceSha256, 'reference image SHA')
  digest(actual.candidateSha256, 'candidate image SHA')
  ensure(
    actual.referenceSha256 !== actual.candidateSha256 ||
      actual.differentPixels === 0,
    'contradictory image digest and difference count',
  )
  const checks = indexed(actual.checks, 'visual assertions', 1)
  sameKeys(
    new Set(checks.keys()),
    new Set(expected.checkIds),
    'visual assertions',
  )
  for (const check of checks.values()) {
    keys(check, ['id', 'conclusion'], 'visual assertion')
    ensure(check.conclusion === 'success', 'visual assertion not successful')
  }
}
export function checkLifecycle(actual, expected) {
  keys(
    actual,
    [
      'id',
      'subjectId',
      'owner',
      'mode',
      'exceptionId',
      'nativeAnchorId',
      'cycles',
    ],
    'lifecycle proof',
  )
  for (const name of ['subjectId', 'owner', 'mode'])
    ensure(actual[name] === expected[name], `lifecycle ${name} mismatch`)
  ensure(
    actual.exceptionId === (expected.exception?.id ?? null),
    'lifecycle exception mismatch',
  )
  ensure(
    actual.nativeAnchorId === (expected.exception?.nativeAnchorId ?? null),
    'lifecycle native anchor mismatch',
  )
  list(actual.cycles, 'observed cycles', expected.cycles)
  ensure(
    actual.cycles.length === expected.cycles,
    'lifecycle cycle scope mismatch',
  )
  for (const [index, cycle] of actual.cycles.entries()) {
    keys(
      cycle,
      [
        'ordinal',
        'beforeOpenOwnedCount',
        'openedOwnedCount',
        'afterCloseOwnedCount',
        'afterCloseNativeAnchorCount',
        'retained',
        'focusRestored',
        'controlsPreserved',
        'accessibleStatePreserved',
      ],
      'lifecycle cycle',
    )
    ensure(cycle.ordinal === index + 1, 'invalid cycle ordinal')
    ensure(
      cycle.beforeOpenOwnedCount === 0 &&
        cycle.openedOwnedCount === 1 &&
        cycle.afterCloseOwnedCount === 0,
      'owned node not exclusively mounted and removed',
    )
    ensure(
      cycle.afterCloseNativeAnchorCount ===
        (expected.mode === 'retain-native' ? 1 : 0),
      'native anchor count mismatch',
    )
    keys(cycle.retained, RESOURCE_FIELDS, 'retained resources')
    ensure(
      RESOURCE_FIELDS.every((field) => cycle.retained[field] === 0),
      'lifecycle resources retained',
    )
    ensure(
      cycle.focusRestored === true &&
        cycle.controlsPreserved === true &&
        cycle.accessibleStatePreserved === true,
      'lifecycle required state not preserved',
    )
  }
}
export function trustedReport(meta, policy, pinnedPolicySha256, bytes) {
  keys(
    meta,
    [
      'runId',
      'attempt',
      'jobId',
      'artifactId',
      'headSha',
      'workflowSha',
      'runConclusion',
      'jobConclusion',
      'expired',
      'archiveVerified',
      'archiveSha256',
      'reportSha256',
    ],
    'trusted provenance',
  )
  for (const name of ['runId', 'jobId', 'artifactId'])
    ensure(
      typeof meta[name] === 'string' && /^[1-9][0-9]*$/u.test(meta[name]),
      `invalid ${name}`,
    )
  natural(meta.attempt, 'run attempt', 1)
  revision(meta.workflowSha, 'workflow SHA')
  ensure(
    meta.headSha === policy.headSha && meta.workflowSha === policy.headSha,
    'trusted CI revision mismatch',
  )
  ensure(
    meta.runConclusion === 'success' &&
      meta.jobConclusion === 'success' &&
      meta.expired === false &&
      meta.archiveVerified === true,
    'artifact not from verified successful CI',
  )
  digest(meta.archiveSha256, 'verified archive SHA')
  digest(meta.reportSha256, 'verified report SHA')
  ensure(
    Buffer.isBuffer(bytes) &&
      bytes.length <= MAX_REPORT_BYTES &&
      hash(bytes) === meta.reportSha256,
    'report digest mismatch',
  )
  return checkReportFields(
    decodeReport(bytes),
    meta,
    policy,
    pinnedPolicySha256,
  )
}
function checkReportFields(report, meta, policy, pinnedPolicySha256) {
  const fields = [
    'version',
    'headSha',
    'baselineSha',
    'policySha256',
    'runId',
    'attempt',
    'jobId',
    'visual',
    'lifecycle',
  ]
  ensure(
    report !== null &&
      typeof report === 'object' &&
      (report.version === 1 || report.version === 2),
    'unsupported report version',
  )
  keys(
    report,
    report.version === 1 ? [...fields, 'artifactId'] : fields,
    'report',
  )
  ensure(
    report.headSha === policy.headSha &&
      report.baselineSha === policy.baselineSha &&
      report.policySha256 === pinnedPolicySha256,
    'report policy/revision binding mismatch',
  )
  const identity =
    report.version === 1
      ? ['runId', 'attempt', 'jobId', 'artifactId']
      : ['runId', 'attempt', 'jobId']
  for (const name of identity)
    ensure(report[name] === meta[name], `report ${name} binding mismatch`)
  return report
}
