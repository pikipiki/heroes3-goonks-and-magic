import type { createTownBuildingMenu } from './town-building-menu.mjs'
import type { PanelMount } from './ui/panel-mount.mjs'

export interface MobileSheetOptions {
  readonly root: HTMLElement
  readonly sheet: HTMLElement
  readonly body: HTMLElement
  readonly mount: PanelMount
  readonly getMode: () => string
  readonly cancelConstruction: ReturnType<
    typeof createTownBuildingMenu
  >['cancel']
  readonly forgetArmy: () => void
  readonly resetGestures: () => void
  readonly closeWeeklyRecruits: () => void
  readonly focusHallUnit: (unitId: number | undefined) => void
}

export interface MobileSheet {
  readonly kind: string
  open(kind: string, title: string): void
  close(): void
}
