export interface HeroArtifactInventorySlot {
  readonly slot: number
  readonly caption: string
  readonly accessibleLabel: string
  readonly label: string
  readonly artwork: { readonly icon: number | undefined } | null
  readonly pressed: boolean
  readonly disabled: boolean
  readonly canReceive: boolean
}

export type HeroArtifactInventoryState =
  | {
      readonly kind: 'worn'
      readonly bodyLabel: string
      readonly extrasLabel: string
      readonly silhouetteSource: string
      readonly bodySlots: readonly HeroArtifactInventorySlot[]
      readonly extraSlots: readonly HeroArtifactInventorySlot[]
    }
  | {
      readonly kind: 'backpack'
      readonly help: string
      readonly slots: readonly HeroArtifactInventorySlot[]
    }

export interface HeroArtifactInventoryProps {
  readonly view: HeroArtifactInventoryState
  readonly selectSlot: (slot: number) => void
}
