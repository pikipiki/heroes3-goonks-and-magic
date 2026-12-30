import type { ViewportGeometry } from './mobile-viewport-conditions.types.mts'

export type ViewportStyleKey =
  'position' | 'right' | 'bottom' | 'top' | 'left' | 'width' | 'height'

export type ViewportAnchorRoot = {
  style: Pick<CSSStyleDeclaration, ViewportStyleKey>
  dataset?: DOMStringMap
}

export type ViewportAnchorHandle = { update: () => void; dispose: () => void }

export type ViewportReading = {
  layoutWidth: number
  layout: ViewportGeometry
  inner: ViewportGeometry
  visible: ViewportGeometry
  dynamic: ViewportGeometry | undefined
  dynamicChanged: boolean
  editing: boolean
  zoomed: boolean
  isLandscape: boolean
  scale: number
  hasVisualArea: boolean
}

export type ViewportDimension = {
  width: number
  height: number
  isLandscape: boolean
}

export type ViewportState = {
  lastLayoutWidth: number | undefined
  lastDynamicWidth: number | undefined
  rotationPending: boolean
  lastUneditedSize: ViewportGeometry | null
  physicalViewports: Map<string, ViewportGeometry>
}

export type ViewportEventBinding = [
  EventTarget | undefined,
  string,
  EventListener,
]
export interface FullscreenEvents {
  readonly pointerdown: { readonly target: object | null }
  readonly click: {
    readonly target: object | null
    readonly isTrusted: boolean
  }
  readonly keydown: { readonly key: string }
}

export type FullscreenListeners = {
  -readonly [Name in keyof FullscreenEvents]: (
    event: FullscreenEvents[Name],
  ) => void
}

export interface FullscreenWindow {
  readonly navigator: Partial<Navigator> & { readonly standalone?: boolean }
  matchMedia(query: string): { readonly matches: boolean }
  readonly document: {
    readonly fullscreenEnabled: boolean
    readonly fullscreenElement?: object | null
    readonly documentElement: {
      requestFullscreen(options?: FullscreenOptions): Promise<void>
    }
    addEventListener<Name extends keyof FullscreenEvents>(
      event: Name,
      listener: FullscreenListeners[Name],
      options: AddEventListenerOptions,
    ): void
  }
}

export type ViewportHandlers = {
  resize: () => void
  schedule: () => void
  wake: () => void
  rotate: () => void
}
export type ViewportRecoveryCallbacks = {
  inactive: () => boolean
  update: () => void
  schedule: () => void
}
export type ViewportRecovery = {
  wake: () => void
  rotate: () => void
  stop: () => void
}
