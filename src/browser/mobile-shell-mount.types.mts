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

export interface MobilePanelOptions {
  readonly root: HTMLElement
  readonly resources: HTMLElement
  readonly battleTeamActions: HTMLElement
  readonly overview: HTMLCanvasElement
  readonly townZoom: HTMLButtonElement
  readonly toast: HTMLElement
}

export interface MobilePanels {
  readonly navigation: HTMLElement
  readonly battlePanel: HTMLElement
  readonly battleSelection: HTMLElement
  readonly menu: HTMLElement
  readonly unitSubtitle: HTMLElement
  readonly unitStats: HTMLElement
  readonly unitSubMount: PanelMount
  readonly unitStatsMount: PanelMount
  readonly battlePanelMount: PanelMount
  readonly resourcesMount: PanelMount
  readonly teamMount: PanelMount
  readonly overviewMount: PanelMount
  readonly townZoomMount: PanelMount
  readonly toastMount: PanelMount
  readonly menuMount: PanelMount
  readonly navMount: PanelMount
}
