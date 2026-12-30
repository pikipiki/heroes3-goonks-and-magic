type RosterOption = 'WOG_OPT_4TH_UPGRADES' | 'WOG_OPT_8TH_MONSTERS'
type Roster = readonly (readonly string[])[]

interface RosterOptions {
  readonly options?: Partial<Record<RosterOption, boolean>>
  readonly resolveCreature?: (identifier: number) => string | undefined
  readonly resolveTown?: (identifier: number) => string | undefined
  readonly baselineTowns?: Readonly<Record<string, Roster>>
}

interface RosterAssignment {
  readonly town: number
  readonly tier: number
  readonly variant: number
  readonly creature: number
}

interface RosterResult {
  readonly option: RosterOption
  readonly assignments: readonly RosterAssignment[]
}

interface AppliedRoster extends RosterResult {
  readonly executed: true
  readonly factions: Readonly<
    Record<string, { readonly town: { readonly creatures: Roster } }>
  >
  readonly scope: string
}

interface UnchangedRoster extends RosterResult {
  readonly executed: false
  readonly factions: Readonly<Record<string, never>>
}

export function compileRosterOptionBlock(
  text: string,
  config?: RosterOptions,
): AppliedRoster | UnchangedRoster

export function originalRosterOptionBlocks(script: string): string[]
