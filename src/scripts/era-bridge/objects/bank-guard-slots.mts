export interface GuardState {
  readonly guardians: {
    readonly type: readonly number[]
    readonly count: readonly number[]
  }
}

export interface TroopPlacement {
  readonly isBank?: unknown
  readonly attackers?: unknown
  readonly defenders?: unknown
}

export interface GuardBank {
  readonly states: readonly GuardState[]
  readonly troopPlacement?: TroopPlacement | null
}

export interface BankLayout {
  readonly defenderUnits: readonly (number | undefined)[]
  readonly [name: string]: unknown
}

export interface BankLayouts {
  readonly creatureBankNarrow: BankLayout
  readonly creatureBankWide: BankLayout
}

export interface GuardLayoutOptions {
  readonly resolveCreature: (
    creature: number | undefined,
  ) => string | null | undefined
  readonly byNative: ReadonlyMap<string, { readonly doubleWide?: boolean }>
  readonly layouts: BankLayouts
}

function fail(code: string, message: string): never {
  throw Object.assign(new Error(message), { code })
}

const isGuardList = (value: unknown): boolean =>
  Array.isArray(value) && value.length === 7

function readSlots(
  value: readonly number[] | undefined,
): readonly number[] | null {
  return value !== undefined && isGuardList(value) ? value : null
}

export function compileEraBankGuardSlots(
  bank: {
    readonly states?:
      | readonly {
          readonly guardians?: {
            readonly type?: readonly number[]
            readonly count?: readonly number[]
          } | null
        }[]
      | null
  },
  { mode = 'strict' }: { readonly mode?: string } = {},
): number[] | undefined {
  if (!['strict', 'native-original-slots'].includes(mode)) {
    fail('INVALID_GUARD_SLOTS_MODE', 'Unknown original guardian slots mode')
  }

  const patterns: number[][] = []
  for (const state of bank.states || []) {
    const guardians = state.guardians
    const types = readSlots(guardians?.type)
    const counts = readSlots(guardians?.count)
    if (types === null || counts === null) return undefined

    patterns.push(
      types.flatMap((cellId, slot) =>
        cellId >= 0 && Number(counts[slot]) > 0 ? [slot] : [],
      ),
    )
  }

  if (!patterns.some((item) => item.some((slot, index) => slot !== index))) {
    return undefined
  }

  if (mode !== 'native-original-slots') {
    fail(
      'UNSUPPORTED_GUARD_SLOTS',
      'Original sparse guardian slots require the native eraBankGuardSlots adapter; compression would lose their original world army slots',
    )
  }

  const first = patterns[0]
  if (
    first !== undefined &&
    patterns.some((item) => JSON.stringify(item) !== JSON.stringify(first))
  ) {
    fail(
      'STATE_DEPENDENT_GUARD_SLOTS',
      'Original guardian slot pattern differs by state; no shared native policy is exact',
    )
  }

  return first
}

function supplied<Option>(option: Option | undefined, name: string): Option {
  if (option === undefined) throw new TypeError('Missing ' + name)

  return option
}

function isValidUnit(value: unknown): boolean {
  return (
    /^[0-9]+$/.test(String(value)) &&
    Number(value) >= 1 &&
    Number(value) <= 186 &&
    ![0, 16].includes(Number(value) % 17)
  )
}

function resolveOriginalLayout(
  bankId: number | string,
  placement: TroopPlacement,
  layouts: BankLayouts | undefined,
): { layoutId: string; baseLayout: BankLayout } | undefined {
  if (
    placement.isBank !== true ||
    ![placement.attackers, placement.defenders].every(
      (items) =>
        Array.isArray(items) && items.length === 7 && items.every(isValidUnit),
    )
  ) {
    return undefined
  }

  return {
    layoutId: 'eraBank' + bankId + 'OriginalLayout',
    baseLayout: structuredClone(
      supplied(layouts, 'layouts').creatureBankNarrow,
    ),
  }
}

function walkGuardStates(
  bank: GuardBank,
  layouts: BankLayouts,
  { resolveCreature, byNative }: Partial<GuardLayoutOptions>,
  positions: (number | undefined)[],
): 'placed' | 'unresolved' | 'conflicting' {
  const required = new Map<number, number | undefined>()
  for (const state of bank.states) {
    let ordinal = 0
    for (let slot = 0; slot < 7; ++slot) {
      const era = state.guardians.type[slot]
      const count = state.guardians.count[slot]
      if (Number(era) < 0 || Number(count) <= 0) continue

      const native = supplied(resolveCreature, 'resolveCreature')(era)
      if (!native) return 'unresolved'

      const metadata = supplied(byNative, 'byNative').get(native)
      if (!metadata) {
        fail(
          'MISSING_NATIVE_GUARD_METADATA',
          'Registered native guardian metadata is absent',
        )
      }

      const source = metadata.doubleWide
        ? layouts.creatureBankWide
        : layouts.creatureBankNarrow
      const position = source.defenderUnits[ordinal]
      if (required.has(ordinal) && required.get(ordinal) !== position)
        return 'conflicting'

      required.set(ordinal, position)
      positions[ordinal] = position
      ++ordinal
    }
  }

  return 'placed'
}

export function resolveEraBankGuardLayout(
  bankId: number | string,
  bank: GuardBank,
  options: Partial<GuardLayoutOptions> = {},
):
  | 'creatureBankNarrow'
  | { layoutId: string; baseLayout: BankLayout }
  | { layoutId: string; layout: BankLayout }
  | undefined {
  if (bank.troopPlacement) {
    return resolveOriginalLayout(bankId, bank.troopPlacement, options.layouts)
  }

  const layouts = supplied(options.layouts, 'layouts')
  const positions = [...layouts.creatureBankNarrow.defenderUnits]
  const walked = walkGuardStates(bank, layouts, options, positions)
  if (walked === 'unresolved') return 'creatureBankNarrow'

  if (walked === 'conflicting') return undefined

  if (
    positions.every(
      (item, index) => item === layouts.creatureBankNarrow.defenderUnits[index],
    )
  ) {
    return 'creatureBankNarrow'
  }

  const layout = {
    ...structuredClone(layouts.creatureBankNarrow),
    defenderUnits: positions,
  }

  return { layoutId: 'eraBank' + bankId + 'MixedLayout', layout }
}
