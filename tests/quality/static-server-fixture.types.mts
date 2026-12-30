export interface FixtureServerOptions {
  readonly port?: string
  readonly prefix?: string
  readonly root?: string
  readonly isolation?: string
}

export interface FixtureRange {
  readonly start: number
  readonly end: number
}

export interface FixtureResponse {
  headers: Record<string, string | number>
  status: number
  body?: string | null | undefined
  writeHead(
    status: number,
    headers?: Readonly<Record<string, string | number>>,
  ): FixtureResponse
  setHeader(name: string, value: string | number): void
  end(): void
}

export type FixtureHandler = (
  request: { url: string; headers: Readonly<Record<string, string>> },
  response: FixtureResponse,
) => void
