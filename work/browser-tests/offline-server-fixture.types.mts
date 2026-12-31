export interface OfflineReply {
  status?: number
  body?: string | undefined
}

export interface OfflineTestServer {
  origin: string
  stop: () => Promise<void>
}
