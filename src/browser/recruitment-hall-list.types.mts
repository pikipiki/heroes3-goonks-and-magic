export interface HallList {
  readonly attach: (list: HTMLElement) => () => void
  readonly resize: () => void
  readonly remember: () => void
  readonly restore: () => void
  readonly forget: () => void
}
