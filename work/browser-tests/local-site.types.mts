import type { IncomingMessage, ServerResponse } from 'node:http'

interface LocalService {
  owns(address: string): boolean
  answer(
    request: IncomingMessage,
    response: ServerResponse,
    options: LocalSiteOptions,
  ): Promise<void>
}

export interface LocalSiteOptions {
  readonly origin: string
  readonly service?: LocalService
  readonly rewritePage?: (page: string) => string
}

export interface LocalSite {
  readonly origin: string
  refused(): number
  cut(): void
  restore(): void
  close(): void
}
