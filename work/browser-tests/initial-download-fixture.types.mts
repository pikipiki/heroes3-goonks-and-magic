import type { ServerResponse } from 'node:http'

export interface Asset {
  path: string
  url: string
  bytes: Buffer
}

export interface TransferRequest {
  path: string
  status: number
  bytes: number
}

export interface Transfer {
  requests: TransferRequest[]
  serve: (key: string, response: ServerResponse) => ServerResponse | void
  interruptedRequests: () => number
  fail: () => void
  finish: () => void
}

export interface DownloadFixture extends Omit<Transfer, 'serve'> {
  url: string
  errors: string[]
  receipts: unknown[]
  close: () => Promise<void>
}
