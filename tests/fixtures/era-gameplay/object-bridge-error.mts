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
