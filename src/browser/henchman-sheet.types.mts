export interface HenchmanUnit {
  readonly id: number
  readonly name?: string | null
  readonly attack?: number
  readonly defense?: number
  readonly damageMin?: number
  readonly damageMax?: number
  readonly health?: number
  readonly speed?: number
}

export interface HenchmanCandidate extends HenchmanUnit {
  readonly slot: number
  readonly available?: boolean
}

export interface Henchman {
  readonly revision: number
  readonly unit?: HenchmanUnit | null
  readonly level?: number
  readonly rank?: number
  readonly alive?: boolean
  readonly experience?: number
  readonly nextLevel?: number
  readonly stackExperienceEnabled?: boolean
  readonly stackExperience?: number
  readonly canResurrect?: boolean
  readonly resurrectionCost?: number
  readonly reviveAnywhere?: boolean
  readonly bannerEnabled?: boolean
  readonly bannerStyle?: number
  readonly canEquipBanner?: boolean
  readonly canEquipHeldBanner?: boolean
  readonly canReturnBanner?: boolean
  readonly returnToArmy?: boolean
  readonly replacementLossPercent?: number
  readonly candidates?: readonly HenchmanCandidate[] | null
}

export interface HenchmanSheetOptions {
  readonly portrait?: (unit: HenchmanUnit) => Node | null
  readonly canAct?: boolean
  readonly pending?: boolean
}

export interface SheetView {
  readonly state: Henchman
  readonly portrait: (unit: HenchmanUnit) => Node | null
  readonly isHeld: boolean
  readonly isWaiting: boolean
}
