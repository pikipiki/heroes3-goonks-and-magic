export interface BuilderHandlers {
  readonly selectOffer: (event: Event) => void
  readonly closePanel: () => void
  readonly confirmOffer: () => void
  readonly openLauncher: () => void
}
