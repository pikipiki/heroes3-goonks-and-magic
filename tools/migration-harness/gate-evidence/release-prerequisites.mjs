import {
  keys,
  ensure,
  revision,
  digest,
  policyDigest,
  uniqueTokens,
  natural,
  indexed,
} from './gate-evidence-common.mjs'

function evaluatePnpm(trustedPnpmProof, policy, expectedJobs) {
  let pnpmQualified = false
  if (trustedPnpmProof !== null) {
    const proof = trustedPnpmProof
    keys(
      proof,
      [
        'manager',
        'headSha',
        'policySha256',
        'qualified',
        'runId',
        'attempt',
        'evidenceSha256',
        'runConclusion',
        'packageIdentityVerified',
        'jobs',
      ],
      'trusted pnpm proof',
    )
    ensure(
      proof.manager === 'pnpm' &&
        typeof proof.packageIdentityVerified === 'boolean',
      'invalid pnpm proof',
    )
    const runQualified = releaseProvenance(
      proof,
      policy.headSha,
      policy.pnpmPolicySha256,
    )
    const jobs = indexed(proof.jobs, 'pnpm jobs')
    for (const [identifier, job] of jobs) {
      keys(job, ['id', 'conclusion'], 'pnpm job')
      ensure(expectedJobs.has(identifier), 'unexpected pnpm job')
      ensure(
        [
          'success',
          'failure',
          'cancelled',
          'timed_out',
          'action_required',
          'neutral',
          'skipped',
          'in_progress',
          'queued',
        ].includes(job.conclusion),
        'unknown pnpm job conclusion',
      )
    }
    pnpmQualified =
      runQualified &&
      proof.packageIdentityVerified &&
      [...expectedJobs].every(
        (identifier) => jobs.get(identifier)?.conclusion === 'success',
      )
  }
  return pnpmQualified
}
const REQUIRED_GATES = ['G0', 'G1', 'G2', 'G3', 'G4', 'G5']
function releasePolicyRequirements(policy, pinnedPolicySha256) {
  keys(
    policy,
    [
      'version',
      'headSha',
      'gatePolicySha256s',
      'pnpmPolicySha256',
      'pnpmJobIds',
    ],
    'release policy',
  )
  ensure(policy.version === 1, 'unsupported release policy version')
  revision(policy.headSha, 'release SHA')
  digest(pinnedPolicySha256, 'pinned release policy SHA')
  ensure(
    policyDigest(policy) === pinnedPolicySha256,
    'release policy digest mismatch',
  )
  keys(policy.gatePolicySha256s, REQUIRED_GATES, 'required gates')
  for (const identifier of REQUIRED_GATES)
    digest(policy.gatePolicySha256s[identifier], `${identifier} policy SHA`)
  digest(policy.pnpmPolicySha256, 'pnpm policy SHA')
  return uniqueTokens(policy.pnpmJobIds, 'required pnpm jobs')
}
function releaseProvenance(proof, headSha, policySha256) {
  ensure(
    proof.headSha === headSha && proof.policySha256 === policySha256,
    'release proof current revision/policy mismatch',
  )
  ensure(
    typeof proof.runId === 'string' && /^[1-9][0-9]*$/u.test(proof.runId),
    'invalid release run ID',
  )
  natural(proof.attempt, 'release run attempt', 1)
  digest(proof.evidenceSha256, 'release evidence SHA')
  ensure(
    typeof proof.qualified === 'boolean',
    'invalid release qualification flag',
  )
  ensure(
    [
      'success',
      'failure',
      'cancelled',
      'timed_out',
      'action_required',
      'neutral',
      'skipped',
      'in_progress',
      'queued',
    ].includes(proof.runConclusion),
    'unknown release conclusion',
  )
  return proof.qualified && proof.runConclusion === 'success'
}
export function evaluateReleasePrerequisites({
  policy,
  currentHeadSha,
  pinnedPolicySha256,
  trustedGateProofs,
  trustedPnpmProof,
}) {
  revision(currentHeadSha, 'current revision')
  ensure(
    policy.headSha === currentHeadSha,
    'release policy not for current revision',
  )
  const expectedJobs = releasePolicyRequirements(policy, pinnedPolicySha256)
  const gates = indexed(trustedGateProofs, 'trusted release gates')
  const validated = new Set()
  for (const [identifier, proof] of gates) {
    ensure(
      REQUIRED_GATES.includes(identifier),
      'unexpected gate in release proof',
    )
    keys(
      proof,
      [
        'id',
        'headSha',
        'policySha256',
        'qualified',
        'runId',
        'attempt',
        'evidenceSha256',
        'runConclusion',
      ],
      'trusted gate proof',
    )
    if (
      releaseProvenance(
        proof,
        policy.headSha,
        policy.gatePolicySha256s[identifier],
      )
    )
      validated.add(identifier)
  }
  const pnpmQualified = evaluatePnpm(trustedPnpmProof, policy, expectedJobs)
  const missingOrUnqualifiedGates = REQUIRED_GATES.filter(
    (identifier) => !validated.has(identifier),
  )
  return {
    headSha: policy.headSha,
    policySha256: pinnedPolicySha256,
    prepublishEvidenceComplete:
      REQUIRED_GATES.filter((identifier) => identifier !== 'G5').every(
        (identifier) => validated.has(identifier),
      ) && pnpmQualified,
    migrationEligible: missingOrUnqualifiedGates.length === 0 && pnpmQualified,
    missingOrUnqualifiedGates,
    pnpmQualified,
  }
}
