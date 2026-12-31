export interface NodeFixtureJson {
  parse(input: Buffer | string): unknown
  stringify: typeof globalThis.JSON.stringify
}
