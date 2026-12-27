export type EditableActiveElementBoundary = {
  readonly tagName?: string
  readonly type?: string
}

export type EditingViewportBoundary = {
  readonly document?: {
    readonly activeElement?: EditableActiveElementBoundary | null
  } | null
}

export type ViewportGeometry = {
  readonly width: number
  readonly height: number
}
