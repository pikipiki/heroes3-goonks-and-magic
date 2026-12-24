export class BridgeError extends Error {
  constructor(code, message, location) {
    super((location ? location + ': ' : '') + message)
    this.name = 'BridgeError'
    this.code = code
    this.location = location
  }
}
export function fail(code, message, location) {
  throw new BridgeError(code, message, location)
}
