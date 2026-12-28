export interface HostingRetrySettings {
  readonly attemptLimit?: number
}

export interface HostingRetryState {
  readonly blocked: boolean
  readonly nextStoredValue: string
}
