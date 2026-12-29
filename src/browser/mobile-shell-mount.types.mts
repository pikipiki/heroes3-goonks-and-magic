import type { anchorMobileViewport } from './mobile-viewport.mjs'
import type { createRootSize } from './root-size.mjs'
import type { PanelMount } from './ui/panel-mount.mjs'

export interface MobileShellMount {
  readonly root: HTMLElement
  readonly sheet: HTMLElement
  readonly body: HTMLElement
  readonly sheetMount: PanelMount
  readonly rootSize: ReturnType<typeof createRootSize>
  readonly viewportAnchor: ReturnType<typeof anchorMobileViewport>
  readonly townZoom: HTMLButtonElement
}
