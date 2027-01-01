function validateBinding<Value extends object>(
  root: Value & { schemaVersion?: unknown; artifact?: unknown },
  artifact: string,
  message: string,
): Value {
  if (
    !root ||
    Object.keys(root).sort().join(',') !== 'artifact,schemaVersion'
  ) {
    throw Error(message)
  }

  if (root.schemaVersion !== 1 || root.artifact !== artifact) {
    throw Error(message)
  }

  return structuredClone(root)
}

export function validateOrbChaos238<Value extends object>(root: Value): Value {
  return validateBinding(
    root,
    'tum-era:artifact238',
    'Invalid source238 Orb Chaos binding',
  )
}

export function validateMassHypnotize253<Value extends object>(
  root: Value,
): Value {
  return validateBinding(
    root,
    'tum-era:artifact253',
    'Invalid original253 mass-Hypnotize binding',
  )
}

export function validateHydraQueen259<Value extends object>(
  root: Value,
): Value {
  return validateBinding(
    root,
    'tum-era:artifact259',
    'Invalid source259 Hydra Queen binding',
  )
}

export function validateWayfarer260<Value extends object>(root: Value): Value {
  return validateBinding(
    root,
    'tum-era:artifact260',
    'Invalid original260 Wayfarer binding',
  )
}
