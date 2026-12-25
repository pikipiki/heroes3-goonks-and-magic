export interface BuilderHandlers {
  readonly selectOffer: (choice: Choice, label: string) => void
  readonly closePanel: () => void
  readonly confirmOffer: () => void
  readonly openLauncher: () => void
}

export interface Choice {
  readonly offerIndex: number
  readonly operation: number
  readonly selection: number
  readonly option: number
}
