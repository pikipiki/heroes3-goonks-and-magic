import {
  keys,
  token,
  natural,
  canonicalJson,
  ensure,
  revision,
  digest,
  policyDigest,
  uniqueTokens,
  indexed,
  sameKeys,
  text,
  fail,
} from './gate-evidence-common.mjs'

function viewport(value) {
  keys(value, ['width', 'height', 'dprMilli'], 'viewport')
  natural(value.width, 'viewport width', 1, 20000)
  natural(value.height, 'viewport height', 1, 20000)
  natural(value.dprMilli, 'DPR milli', 1, 10000)
}
export const visualIdentity = [
  'id',
  'entryId',
  'caseId',
  'state',
  'browser',
  'locale',
  'viewport',
]
export function visualTuple(row) {
  for (const name of visualIdentity.filter((name) => name !== 'viewport'))
    token(row[name], name)
  viewport(row.viewport)
  return canonicalJson(
    visualIdentity.filter((name) => name !== 'id').map((field) => row[field]),
  )
}
function defineVisualRequirements(rows, entryIds) {
  const visual = indexed(rows, 'visual requirements', 1)
  const seenTuples = new Set(),
    seenEntries = new Set()
  for (const row of visual.values()) {
    keys(
      row,
      [...visualIdentity, 'comparedPixels', 'maxDifferentPixels', 'checkIds'],
      'visual requirement',
    )
    const tuple = visualTuple(row)
    ensure(!seenTuples.has(tuple), 'duplicate visual case tuple')
    seenTuples.add(tuple)
    seenEntries.add(row.entryId)
    natural(row.comparedPixels, 'expected compared pixels', 1)
    natural(
      row.maxDifferentPixels,
      'maximum differing pixels',
      0,
      row.comparedPixels - 1,
    )
    uniqueTokens(row.checkIds, 'required assertions')
  }
  sameKeys(seenEntries, entryIds, 'catalogue entries')
  return visual
}
function defineLifecycleRequirements(rows, subjects) {
  const lifecycle = indexed(rows, 'lifecycle requirements', 1)
  const seenSubjects = new Set(),
    seenExceptions = new Set(),
    seenAnchors = new Set()
  for (const row of lifecycle.values()) {
    keys(
      row,
      ['id', 'subjectId', 'owner', 'mode', 'cycles', 'exception'],
      'lifecycle requirement',
    )
    token(row.subjectId, 'subject')
    token(row.owner, 'owner')
    natural(row.cycles, 'required cycles', 2, 100)
    ensure(!seenSubjects.has(row.subjectId), 'duplicate lifecycle subject')
    seenSubjects.add(row.subjectId)
    if (row.mode === 'unmount')
      ensure(row.exception === null, 'unmount must not carry exception')
    else if (row.mode === 'retain-native') {
      keys(
        row.exception,
        ['id', 'nativeAnchorId', 'reviewRef', 'reason'],
        'native exception',
      )
      token(row.exception.id, 'exception ID')
      token(row.exception.nativeAnchorId, 'native anchor')
      token(row.exception.reviewRef, 'review ref')
      text(row.exception.reason, 'exception reason')
      ensure(
        !seenExceptions.has(row.exception.id) &&
          !seenAnchors.has(row.exception.nativeAnchorId),
        'native exception or anchor reused',
      )
      seenExceptions.add(row.exception.id)
      seenAnchors.add(row.exception.nativeAnchorId)
    } else fail('unknown lifecycle mode')
  }
  sameKeys(seenSubjects, subjects, 'lifecycle subjects')
  return lifecycle
}
export function definePolicy(policy, pinnedPolicySha256) {
  keys(
    policy,
    [
      'version',
      'headSha',
      'baselineSha',
      'entryIds',
      'lifecycleSubjectIds',
      'visual',
      'lifecycle',
    ],
    'policy',
  )
  ensure(policy.version === 1, 'unsupported policy version')
  revision(policy.headSha, 'head SHA')
  revision(policy.baselineSha, 'baseline SHA')
  digest(pinnedPolicySha256, 'pinned policy SHA')
  ensure(policyDigest(policy) === pinnedPolicySha256, 'policy digest mismatch')
  const entryIds = uniqueTokens(policy.entryIds, 'catalogue entries')
  const subjects = uniqueTokens(
    policy.lifecycleSubjectIds,
    'lifecycle subjects',
  )
  const visual = defineVisualRequirements(policy.visual, entryIds)
  const lifecycle = defineLifecycleRequirements(policy.lifecycle, subjects)
  return { visual, lifecycle }
}
