const COMMAND_LENGTH = 6

function isCommand(
  values: readonly unknown[],
): values is [number, number, number, number, number, number] {
  if (values.length !== COMMAND_LENGTH) {
    return false
  }

  for (const value of values) {
    if (typeof value !== 'number') {
      return false
    }
  }

  return true
}

export function requireCommand(
  values: unknown,
): [number, number, number, number, number, number] {
  if (!Array.isArray(values) || !isCommand(values)) {
    throw new TypeError('Expected six numeric command fields')
  }

  return values
}
