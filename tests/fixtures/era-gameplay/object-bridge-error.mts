export class ObjectBridgeError extends Error {
  constructor(
    code: string,
    message: string,
    details: Record<string, unknown> = {},
  ) {
    super(message)
    this.name = 'ObjectBridgeError'
    this.code = code
    this.details = details
  }

  declare readonly code: string
  declare readonly details: Record<string, unknown>
}

export function integer(
  value: unknown,
  field: string,
  minimum = 0,
  maximum = Number.MAX_SAFE_INTEGER,
): number {
  const valid = typeof value === 'number' && Number.isSafeInteger(value)
  if (!valid || value < minimum || value > maximum) {
    throw new ObjectBridgeError('INVALID_INTEGER', 'Invalid ' + field, {
      value,
    })
  }
  return value
}
