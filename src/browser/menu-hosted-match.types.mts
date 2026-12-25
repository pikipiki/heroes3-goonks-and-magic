export interface HostedMatchPage {
  readonly request: (matchCode: string | null) => void
  readonly mount: (host: HTMLElement | null) => () => void
  readonly back: () => boolean
  readonly dispose: () => void
}
