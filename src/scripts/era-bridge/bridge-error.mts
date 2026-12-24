export class BridgeError extends Error {
  declare readonly code: string
  declare readonly location: string | undefined

  constructor(code: string, message: string, location?: string) {
    super((location ? location + ': ' : '') + message)
    this.name = 'BridgeError'
    this.code = code
    this.location = location
  }
}

export function fail(code: string, message: string, location?: string): never {
  throw new BridgeError(code, message, location)
}
