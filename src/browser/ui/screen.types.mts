import type { ScreenComponents } from './components.types.mjs'

export type ScreenAction = HTMLElement & { disabled?: boolean | undefined }

export interface ScreenInstallation extends ScreenComponents {
  readonly refresh: () => void
}

export type ScreenSessionOwner = Record<symbol, ScreenInstallation | undefined>

export type ScreenScope = HTMLElement | Document | DocumentFragment
