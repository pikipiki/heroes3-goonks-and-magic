export interface NativeSurfaceProps {
  readonly className: string
  readonly attach: (host: Element) => () => void
}
