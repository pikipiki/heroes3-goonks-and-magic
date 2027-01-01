export interface SheetUnit {
  readonly id?: number
  readonly name?: string | null
  readonly attack?: number
  readonly defense?: number
  readonly damageMin?: number
  readonly damageMax?: number
  readonly health?: number
  readonly speed?: number
}

export interface HenchmanUnit extends SheetUnit {
  readonly key?: string
  readonly id: number
}

export type HenchmanCandidate<Unit extends SheetUnit = HenchmanUnit> = Unit & {
  readonly slot: number
  readonly available?: boolean
}

export interface Henchman<Unit extends SheetUnit = HenchmanUnit> {
  readonly revision: number
  readonly unit?: Unit | null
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
  readonly candidates?: readonly HenchmanCandidate<Unit>[] | null
}

export interface HenchmanSheetOptions<Unit extends SheetUnit = HenchmanUnit> {
  readonly portrait?: (unit: Unit) => Node | null
  readonly canAct?: boolean
  readonly pending?: boolean
}

export interface SheetView<Unit extends SheetUnit> {
  readonly state: Henchman<Unit>
  readonly portrait: (unit: Unit) => Node | null
  readonly isHeld: boolean
  readonly isWaiting: boolean
}
