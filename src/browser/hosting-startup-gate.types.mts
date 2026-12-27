export interface HostingStartupInput {
  readonly secure: boolean
  readonly isolated: boolean
  readonly workerAvailable: boolean
}

export type HostingStartupResult =
  'secure-required' | 'game' | 'worker-required' | 'install'
