interface BankFormation {
  attackerUnits: number[]
  defenderUnits: number[]
}
export interface BankLayouts {
  creatureBankNarrow: BankFormation
  creatureBankWide: BankFormation
}

export interface GuardState {
  guardians: { type: number[]; count: number[] }
}

interface Placement {
  isBank: boolean
  attackers: number[]
  defenders: number[]
}

interface GuardOptions {
  layouts?: BankLayouts
  resolveCreature?: (identifier: number) => string | undefined
  byNative?: ReadonlyMap<string, { doubleWide: boolean }>
}

type GuardLayout =
  | { layoutId: string; baseLayout: BankFormation }
  | { layoutId: string; layout: BankFormation }
  | 'creatureBankNarrow'
  | undefined

export function compileEraBankGuardSlots(
  bank: { states?: readonly GuardState[] },
  options?: { mode?: string },
): number[] | undefined

export function resolveEraBankGuardLayout(
  bankId: number,
  bank: { states: GuardState[] } | { troopPlacement: Placement },
  options?: GuardOptions,
): GuardLayout
