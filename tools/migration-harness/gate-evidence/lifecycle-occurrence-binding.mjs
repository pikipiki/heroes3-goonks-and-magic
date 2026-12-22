import {
  canonicalJson,
  digest,
  ensure,
  indexed,
  keys,
  list,
  natural,
  policyDigest,
  revision,
  sameKeys,
  token,
  uniqueTokens,
} from './gate-evidence-common.mjs'
import { definePolicy } from './gate-evidence-policy.mjs'
import { validateGateEvidence } from './gate-evidence.mjs'

function relativeSource(path) {
  token(path, 'diagnostic path')
  ensure(
    path
      .split('/')
      .every(
        (part) =>
          /^[A-Za-z0-9._-]+$/u.test(part) && part !== '.' && part !== '..',
      ),
    'diagnostic source must be a relative file path',
  )
}
function pairKey({ path, ruleId }) {
  relativeSource(path)
  token(ruleId, 'diagnostic rule')
  return canonicalJson([path, ruleId])
}
export function occurrenceId(baselineSha, occurrence) {
  const coordinates = { ...occurrence }
  delete coordinates.id
  return policyDigest({ baselineSha, ...coordinates })
}
function coordinate(row) {
  keys(
    row,
    [
      'id',
      'path',
      'ruleId',
      'sourceSha256',
      'line',
      'column',
      'endLine',
      'endColumn',
      'messageId',
      'nodeType',
    ],
    'diagnostic occurrence',
  )
  digest(row.sourceSha256, 'diagnostic source hash')
  natural(row.line, 'diagnostic line', 1)
  natural(row.column, 'diagnostic column', 1)
  ensure(
    (row.endLine === null) === (row.endColumn === null),
    'incomplete diagnostic end position',
  )
  if (row.endLine !== null) {
    natural(row.endLine, 'end line', row.line)
    natural(
      row.endColumn,
      'end column',
      row.endLine === row.line ? row.column : 1,
    )
  }
  if (row.messageId !== null) token(row.messageId, 'diagnostic message ID')
  if (row.nodeType !== null) token(row.nodeType, 'diagnostic node type')
}
function defineInventory(inventory, pinnedInventorySha256) {
  keys(
    inventory,
    [
      'version',
      'baselineSha',
      'suppressionManifestSha256',
      'pairs',
      'occurrences',
    ],
    'diagnostic inventory',
  )
  ensure(inventory.version === 1, 'unsupported diagnostic version')
  revision(inventory.baselineSha, 'diagnostic baseline')
  digest(inventory.suppressionManifestSha256, 'suppression manifest hash')
  digest(pinnedInventorySha256, 'pinned diagnostic inventory')
  ensure(
    policyDigest(inventory) === pinnedInventorySha256,
    'diagnostic inventory hash mismatch',
  )
  const pairs = new Map()
  for (const pair of list(inventory.pairs, 'diagnostic pairs', 1)) {
    keys(pair, ['path', 'ruleId', 'count'], 'diagnostic pair')
    natural(pair.count, 'diagnostic count', 1, 10000)
    const identifier = pairKey(pair)
    ensure(!pairs.has(identifier), 'duplicate diagnostic pair')
    pairs.set(identifier, pair.count)
  }
  const occurrences = indexed(
    inventory.occurrences,
    'diagnostic occurrences',
    1,
  )
  const actual = new Map()
  const sourceHashes = new Map()
  for (const row of occurrences.values()) {
    coordinate(row)
    ensure(
      occurrenceId(inventory.baselineSha, row) === row.id,
      'diagnostic identity mismatch',
    )
    const identifier = pairKey(row)
    ensure(
      !sourceHashes.has(row.path) ||
        sourceHashes.get(row.path) === row.sourceSha256,
      'conflicting source hashes',
    )
    sourceHashes.set(row.path, row.sourceSha256)
    actual.set(identifier, (actual.get(identifier) ?? 0) + 1)
  }
  sameKeys(
    new Set(pairs.keys()),
    new Set(actual.keys()),
    'diagnostic pair inventory',
  )
  for (const [identifier, count] of pairs)
    ensure(actual.get(identifier) === count, 'diagnostic pair count mismatch')
  return occurrences
}
export function validateDiagnosticInventory({
  inventory,
  pinnedInventorySha256,
}) {
  const occurrences = defineInventory(inventory, pinnedInventorySha256)
  return {
    baselineSha: inventory.baselineSha,
    inventorySha256: pinnedInventorySha256,
    diagnostics: occurrences.size,
    pairs: inventory.pairs.length,
    files: new Set([...occurrences.values()].map(({ path }) => path)).size,
  }
}
function defineBindings({
  binding,
  pinnedBindingSha256,
  inventory,
  pinnedInventorySha256,
  policy,
  pinnedPolicySha256,
  definitions,
  occurrences,
}) {
  keys(
    binding,
    [
      'version',
      'baselineSha',
      'candidateSha',
      'inventorySha256',
      'policySha256',
      'rows',
    ],
    'occurrence bindings',
  )
  ensure(binding.version === 1, 'unsupported binding version')
  digest(pinnedBindingSha256, 'pinned occurrence bindings')
  ensure(
    policyDigest(binding) === pinnedBindingSha256,
    'occurrence bindings hash mismatch',
  )
  ensure(
    binding.baselineSha === inventory.baselineSha &&
      policy.baselineSha === inventory.baselineSha &&
      binding.candidateSha === policy.headSha &&
      binding.inventorySha256 === pinnedInventorySha256 &&
      binding.policySha256 === pinnedPolicySha256,
    'occurrence bindings revision or provenance mismatch',
  )
  const bound = indexed(binding.rows, 'occurrence bindings rows')
  for (const row of bound.values()) {
    keys(row, ['id', 'lifecycleIds', 'reviewRef'], 'occurrence binding')
    ensure(occurrences.has(row.id), 'unknown diagnostic occurrence')
    token(row.reviewRef, 'occurrence scope review reference')
    const lifecycleIds = uniqueTokens(
      row.lifecycleIds,
      'bound lifecycle requirements',
    )
    for (const identifier of lifecycleIds)
      ensure(
        definitions.lifecycle.has(identifier),
        'unknown lifecycle requirement',
      )
  }
  return bound
}
export function reconcileLifecycleOccurrences({
  inventory,
  pinnedInventorySha256,
  binding,
  pinnedBindingSha256,
  policy,
  pinnedPolicySha256,
  artifacts,
}) {
  const occurrences = defineInventory(inventory, pinnedInventorySha256)
  const definitions = definePolicy(policy, pinnedPolicySha256)
  const bound = defineBindings({
    binding,
    pinnedBindingSha256,
    inventory,
    pinnedInventorySha256,
    policy,
    pinnedPolicySha256,
    definitions,
    occurrences,
  })
  const validated = validateGateEvidence({
    policy,
    pinnedPolicySha256,
    artifacts,
  })
  const missingLifecycle = new Set(validated.missingLifecycle)
  const unbound = []
  const withoutProof = []
  for (const identifier of occurrences.keys()) {
    const row = bound.get(identifier)
    if (!row) unbound.push(identifier)
    else if (
      row.lifecycleIds.some((lifecycleId) => missingLifecycle.has(lifecycleId))
    )
      withoutProof.push(identifier)
  }
  return {
    candidateSha: validated.headSha,
    baselineSha: inventory.baselineSha,
    inventorySha256: pinnedInventorySha256,
    bindingSha256: pinnedBindingSha256,
    policySha256: pinnedPolicySha256,
    diagnostics: occurrences.size,
    diagnosticsWithLifecycleProof:
      occurrences.size - unbound.length - withoutProof.length,
    unbound: unbound.sort(),
    withoutProof: withoutProof.sort(),
    occurrenceLifecycleQualified:
      unbound.length === 0 &&
      withoutProof.length === 0 &&
      validated.g4Qualified,
  }
}
