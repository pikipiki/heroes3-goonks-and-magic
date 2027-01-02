const PERCEIVED_STRENGTH_MULTIPLIER = 3
const MINOR_INTERFERENCE = 10
const MAJOR_INTERFERENCE = 25
const EQUALIZERS = new Set(['tum-era:artifact264', 'tum-era:artifact265'])

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function policyEntries(policy: unknown, failure: Error): [string, unknown][] {
  if (
    !isRecord(policy) ||
    Object.keys(policy).sort().join(',') !== 'artifacts,schemaVersion'
  ) {
    throw failure
  }

  if (policy['schemaVersion'] !== 1 || !isRecord(policy['artifacts'])) {
    throw failure
  }

  return Object.entries(policy['artifacts'])
}

function hasField(
  value: unknown,
  field: string,
): value is Record<string, unknown> {
  return isRecord(value) && Object.keys(value).join(',') === field
}

function isEmpty(value: unknown): boolean {
  return isRecord(value) && Object.keys(value).length === 0
}

function interferencePercent(identity: string): number {
  if (
    identity === 'tum-era:artifact269' ||
    identity === 'tum-era:artifact270'
  ) {
    return MINOR_INTERFERENCE
  }

  if (identity === 'tum-era:artifact271') {
    return MAJOR_INTERFERENCE
  }

  return 0
}

export function validateInterferencePolicy<Value>(policy: Value): Value {
  const entries = policyEntries(
    policy,
    Error('Invalid source Interference services'),
  )

  for (const [identity, service] of entries) {
    const percent = interferencePercent(identity)

    if (!percent || !hasField(service, 'interference')) {
      throw Error('Unsupported source Interference contract')
    }

    const binding = service['interference']
    if (!hasField(binding, 'percent') || binding['percent'] !== percent) {
      throw Error('Unsupported source Interference contract')
    }
  }

  return structuredClone(policy)
}

export function validateStatefulArtifactPolicy<Value>(policy: Value): Value {
  const entries = policyEntries(
    policy,
    Error('Invalid source stateful artifact services'),
  )

  for (const [identity, service] of entries) {
    if (!EQUALIZERS.has(identity) || !hasField(service, 'storedEqualization')) {
      throw Error('Unsupported source stored equalization binding')
    }

    if (!isEmpty(service['storedEqualization'])) {
      throw Error('Unsupported source stored equalization binding')
    }
  }

  return structuredClone(policy)
}

function validStrength(service: unknown): boolean {
  if (!hasField(service, 'perceivedStrength')) {
    return false
  }

  const strength = service['perceivedStrength']

  return (
    hasField(strength, 'multiplier') &&
    strength['multiplier'] === PERCEIVED_STRENGTH_MULTIPLIER
  )
}

export function validateAdvancedArtifactPolicy<Value>(policy: Value): Value {
  const entries = policyEntries(
    policy,
    new TypeError('Invalid source advanced artifact policy'),
  )

  for (const [identity, service] of entries) {
    if (identity === 'tum-era:artifact180') {
      if (!validStrength(service)) {
        throw new TypeError('Original180 requires perceived multiplier3')
      }
    } else if (identity === 'tum-era:artifact220') {
      if (
        !hasField(service, 'lightningRod') ||
        !isEmpty(service['lightningRod'])
      ) {
        throw new TypeError('Original220 requires named LightningRod service')
      }
    } else {
      throw new TypeError('Unsupported advanced artifact identity')
    }
  }

  return policy
}
