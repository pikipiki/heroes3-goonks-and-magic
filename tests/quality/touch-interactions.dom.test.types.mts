export interface ClickEventLike {
  detail: number
  isTrusted: boolean
  stopPropagation: () => void
}
