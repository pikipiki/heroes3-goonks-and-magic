export type HeroArtifactCombination = 0 | 1

export interface HeroArtifactCombinationControl {
  readonly kind: HeroArtifactCombination
  readonly label: string
  readonly disabled: boolean
}

export type HeroArtifactControls =
  | { readonly kind: 'none' }
  | {
      readonly kind: 'item'
      readonly moveLabel: string
      readonly moveDisabled: boolean
      readonly combination: HeroArtifactCombinationControl | null
    }
  | {
      readonly kind: 'move'
      readonly confirmLabel: string
      readonly confirmDisabled: boolean
      readonly cancelLabel: string
    }

export interface HeroArtifactCardState {
  readonly title: string
  readonly description: string
  readonly controls: HeroArtifactControls
}

export interface HeroArtifactCardActions {
  readonly move: () => void
  readonly combine: (kind: HeroArtifactCombination) => void
  readonly confirm: () => void
  readonly cancel: () => void
}

export interface HeroArtifactCardProps {
  readonly view: HeroArtifactCardState
  readonly actions: Omit<HeroArtifactCardActions, 'combine'> & {
    readonly combine: () => void
  }
  readonly dock: HTMLElement
}
