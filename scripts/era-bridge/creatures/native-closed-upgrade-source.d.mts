interface SourceUpgrade {
  from: number | undefined
  to: number | undefined
  line: number
  text: string
  conditionDepth: number
}

interface ResolvedSourceUpgrade extends SourceUpgrade {
  from: number
  to: number
}

interface SourceUpgrades {
  upgrades: Map<number, ResolvedSourceUpgrade>
  unresolved: SourceUpgrade[]
  conditional: SourceUpgrade[]
}

export function readUnconditionalSourceUpgrades(
  script: string,
  constantText: string,
  builtins?: Readonly<Record<string, number>>,
): SourceUpgrades
