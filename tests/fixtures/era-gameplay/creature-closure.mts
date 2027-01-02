import type {
  ClosureResult,
  CreatureCandidate,
  ExperienceConflict,
  ExperienceRow,
  MissingDependency,
} from './creature-closure.types.mts'

const FLAG_BITS: Readonly<Record<string, number>> = {
  A: 19,
  B: 3,
  F: 1,
  M: 17,
  p: 10,
  P: 10,
  R: 16,
  U: 18,
  D: 15,
}
const ALIVE_MASK = 16

export function intrinsicXPObligations(
  flags: number,
  sourceRows: readonly ExperienceRow[],
): ExperienceConflict[] {
  const mask = flags >>> 0
  const conflicts: ExperienceConflict[] = []

  for (const { code, modifier, line, values } of sourceRows) {
    const flagIndex = FLAG_BITS[modifier]

    if (code !== 'f' || flagIndex === undefined) {
      continue
    }

    const present = (mask & (2 ** flagIndex)) !== 0

    if (present && values.includes(0)) {
      conflicts.push({
        code: 'xp-clears-intrinsic-source-flag-not-native-bonus',
        modifier,
        line,
      })
    }

    const duplicateAttack = present && modifier === 'D'

    if (duplicateAttack && values.includes(1)) {
      conflicts.push({
        code: 'xp-doubleattack-would-duplicate-intrinsic-additional-attack',
        line,
      })
    }

    const undeadOnLivingCreature = modifier === 'U' && (mask & ALIVE_MASK) !== 0

    if (undeadOnLivingCreature && values.includes(1)) {
      conflicts.push({
        code: 'xp-introduces-unproved-ALIVE-plus-UNDEAD',
        line,
      })
    }
  }

  return conflicts
}

export function closeCreatureDependencies<Candidate extends CreatureCandidate>(
  records: readonly Candidate[],
  registered: ReadonlySet<string> = new Set(),
): ClosureResult<Candidate> {
  const identities = new Set<string>()
  const eligible = new Set<string>()
  const removed: MissingDependency[] = []

  for (const { nativeId, obligations } of records) {
    if (identities.has(nativeId) || registered.has(nativeId)) {
      throw Error('Conflicting creature identity:' + nativeId)
    }

    identities.add(nativeId)

    if (obligations.length === 0) {
      eligible.add(nativeId)
    }
  }

  let changed = true

  while (changed) {
    changed = false

    for (const { nativeId, dependencies } of records) {
      if (!eligible.has(nativeId)) {
        continue
      }

      const missing = dependencies.filter(
        (target) => !registered.has(target) && !eligible.has(target),
      )

      if (missing.length) {
        eligible.delete(nativeId)
        removed.push({ nativeId, missing, code: 'dependency-not-closed' })
        changed = true
      }
    }
  }

  const accepted = records.filter(({ nativeId }) => eligible.has(nativeId))
  const rejected = records.filter(({ nativeId }) => !eligible.has(nativeId))

  return { accepted, rejected, removed }
}

export function assertPinned(
  label: string,
  actual: string,
  expected: string,
): void {
  if (actual !== expected) {
    throw Error('Changed pinned source:' + label)
  }
}
