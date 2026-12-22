import { list, keys, ensure, indexed } from './gate-evidence-common.mjs'
import { definePolicy } from './gate-evidence-policy.mjs'
import {
  checkVisual,
  checkLifecycle,
  trustedReport,
} from './gate-evidence-proof.mjs'
export { policyDigest, encodeReport } from './gate-evidence-common.mjs'
export { evaluateReleasePrerequisites } from './release-prerequisites.mjs'

export function validateGateEvidence({
  policy,
  pinnedPolicySha256,
  artifacts,
}) {
  const definitions = definePolicy(policy, pinnedPolicySha256)
  const visualProofs = new Set(),
    lifecycleProofs = new Set(),
    artifactIds = new Set()
  for (const artifact of list(artifacts, 'artifacts')) {
    keys(artifact, ['trustedProvenance', 'reportBytes'], 'artifact')
    const report = trustedReport(
      artifact.trustedProvenance,
      policy,
      pinnedPolicySha256,
      artifact.reportBytes,
    )
    const artifactId = artifact.trustedProvenance.artifactId
    ensure(!artifactIds.has(artifactId), 'duplicate artifact')
    artifactIds.add(artifactId)
    ensure(
      list(report.visual, 'report visuals').length +
        list(report.lifecycle, 'report lifecycle').length >
        0,
      'empty report',
    )
    for (const [kind, seen, checker] of [
      ['visual', visualProofs, checkVisual],
      ['lifecycle', lifecycleProofs, checkLifecycle],
    ]) {
      for (const [identifier, row] of indexed(report[kind], `${kind} proofs`)) {
        ensure(definitions[kind].has(identifier), `${kind}: unknown proof ID`)
        ensure(!seen.has(identifier), `${kind}: duplicate proof ID`)
        checker(row, definitions[kind].get(identifier))
        seen.add(identifier)
      }
    }
  }
  const missingVisual = [...definitions.visual.keys()]
    .filter((identifier) => !visualProofs.has(identifier))
    .sort()
  const missingLifecycle = [...definitions.lifecycle.keys()]
    .filter((identifier) => !lifecycleProofs.has(identifier))
    .sort()
  return {
    headSha: policy.headSha,
    policySha256: pinnedPolicySha256,
    qualified: missingVisual.length === 0 && missingLifecycle.length === 0,
    g2Qualified: missingVisual.length === 0,
    g4Qualified: missingLifecycle.length === 0,
    missingVisual,
    missingLifecycle,
  }
}
