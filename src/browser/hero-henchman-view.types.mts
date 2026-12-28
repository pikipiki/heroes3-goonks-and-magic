import type {
  Henchman,
  HenchmanCandidate,
  HenchmanSheetOptions,
  HenchmanUnit,
} from './henchman-sheet.mjs'

export interface HeroHenchmanSource {
  readonly henchman?: Henchman
  readonly picked?: unknown
}

export type HeroHenchmanOptions = Pick<
  HenchmanSheetOptions,
  'canAct' | 'pending'
>

export interface HeroHenchmanCompanion {
  readonly kind: 'alive' | 'dead'
  readonly unit: HenchmanUnit
  readonly canDismiss: boolean
  readonly canResurrect: boolean
}

export interface HeroHenchmanBannerStyle {
  readonly style: number
  readonly selected: boolean
  readonly enabled: boolean
}

export interface HeroHenchmanBanner {
  readonly equipped: boolean
  readonly styles: readonly HeroHenchmanBannerStyle[]
  readonly canEquip: boolean
  readonly canReturn: boolean
  readonly showGiveHeld: boolean
  readonly canGiveHeld: boolean
}

export interface HeroHenchmanCandidate {
  readonly candidate: HenchmanCandidate
  readonly enabled: boolean
}

export interface HeroHenchmanView {
  readonly state: Henchman
  readonly revision: number
  readonly pending: boolean
  readonly companion: { readonly kind: 'empty' } | HeroHenchmanCompanion
  readonly banner: HeroHenchmanBanner | null
  readonly candidates: readonly HeroHenchmanCandidate[]
}
