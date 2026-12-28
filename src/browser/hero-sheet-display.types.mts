export interface HeroSheetDisplayOptions {
  readonly root: HTMLElement
  readonly onViewChange: () => void
}

export interface HeroSheetDisplay {
  readonly show: () => void
  readonly showClassic: () => void
  readonly showMobile: () => void
  readonly clear: () => void
}
