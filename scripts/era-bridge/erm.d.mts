interface ErmOptions {
  source?: string
  constants?: Readonly<Record<string, number>>
  resolveCreature?: (identifier: number) => string | undefined
  resolveTown?: (identifier: number) => string | undefined
  baselineTowns?: Readonly<
    Record<string, readonly (readonly (string | undefined)[])[]>
  >
}

type ErmOperation = {
  event: string
  source: string
  line: number
} & (
  | { type: 'creature.upgrade'; from: number; to: number }
  | {
      type: 'town.creature'
      town: number
      level: number
      variant: number
      eraId: number
    }
)

interface ErmDefinitions {
  creatures: Record<string, { upgrades: string[] }>
  factions: Record<string, { town: { creatures: string[][] } }>
  provenance: { source: string; operations: ErmOperation[] }
  nativeExecution: 'VCMI creature and faction handlers'
}

export function compileErmDefinitions(
  text: string,
  options?: ErmOptions,
): ErmDefinitions
