interface CreatureDependencies {
  nativeId: string
  dependencies: readonly string[]
  obligations: readonly string[]
}

interface RemovedCreature {
  nativeId: string
  missing: string[]
  code: 'dependency-not-closed'
}

interface CreatureClosure<Creature extends CreatureDependencies> {
  accepted: Creature[]
  rejected: Creature[]
  removed: RemovedCreature[]
}

export function closeCreatureDependencies<
  Creature extends CreatureDependencies,
>(
  records: readonly Creature[],
  registered?: ReadonlySet<string>,
): CreatureClosure<Creature>
export function assertPinned(
  label: string,
  actual: unknown,
  expected: unknown,
): void
