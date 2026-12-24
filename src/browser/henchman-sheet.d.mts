export interface HenchmanUnit {
  readonly id: number
  readonly name?: string
}

export interface Henchman {
  readonly revision: number
  readonly canEquipHeldBanner?: boolean
}

export declare function renderHenchmanSheet(
  hero: { readonly henchman?: Henchman; readonly picked?: unknown },
  options?: {
    readonly portrait?: (unit: HenchmanUnit) => string
    readonly canAct?: boolean
    readonly pending?: boolean
  },
): string
