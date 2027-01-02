import { COMMON_DWELLING, SPECIAL_DWELLING } from './dwelling-table.mts'
import { integer, ObjectBridgeError } from './object-bridge-error.mts'
import type {
  GuardSettings,
  GuardStack,
  DwellingDefinition,
  DwellingOptions,
  DwellingRow,
  NativeDwelling,
} from './dwelling-table.types.mts'

const GUARDED_LEVEL = 4
const GUARD_WEEKS = 3
const GROUPS = [COMMON_DWELLING, SPECIAL_DWELLING]
const RANDOM_FIELDS = new Set([
  'value',
  'rarity',
  'mapLimit',
  'zoneLimit',
  'neutralAllowed',
])

function creatureName(
  resolveCreature: DwellingOptions['resolveCreature'],
  identifier: number,
): string {
  if (typeof resolveCreature !== 'function') {
    throw new ObjectBridgeError(
      'MISSING_RESOLVER',
      'Explicit creature resolver required',
    )
  }
  const value = resolveCreature(identifier)
  if (typeof value !== 'string' || !value) {
    throw new ObjectBridgeError(
      'UNRESOLVED_ID',
      'Unresolved creature ' + identifier,
      { id: identifier },
    )
  }
  return value
}

function nativeGuards(
  guards: DwellingOptions['guards'],
  resolveCreature: DwellingOptions['resolveCreature'],
): NativeDwelling['guards'] {
  if (guards === undefined) {
    throw new ObjectBridgeError(
      'UNVERIFIED_GUARDS',
      'Provide explicit verified guard stacks or boolean',
    )
  }
  if (typeof guards === 'boolean') {
    return guards
  }
  if (!Array.isArray(guards)) {
    throw new ObjectBridgeError(
      'INVALID_GUARDS',
      'Guards must be a boolean or list of source-ID stacks',
    )
  }
  return guards.map((guard) => {
    const creature = integer(guard.creatureId, 'guard creature')
    const type = creatureName(resolveCreature, creature)
    const amount = integer(guard.amount, 'guard amount', 1)
    return { type, amount }
  })
}

function randomSettings(
  nativeRmg: Record<string, unknown>,
): Record<string, unknown> {
  for (const [field, value] of Object.entries(nativeRmg)) {
    if (!RANDOM_FIELDS.has(field)) {
      throw new ObjectBridgeError(
        'UNSUPPORTED_DWELLING_RMG',
        'Unknown native dwelling RMG field',
        { key: field },
      )
    }
    if (field === 'neutralAllowed') {
      if (typeof value !== 'boolean') {
        throw new ObjectBridgeError(
          'INVALID_DWELLING_RMG',
          'neutralAllowed must be boolean',
        )
      }
    } else {
      integer(value, 'native RMG ' + field)
    }
  }
  return structuredClone(nativeRmg)
}

export function compileDwelling(
  row: DwellingRow,
  {
    templates,
    resolveCreature,
    guards,
    nativeRmg,
    name = row.name,
    objectId = 'dwelling' + row.objectSubtype,
  }: DwellingOptions = {},
): DwellingDefinition {
  if (!GROUPS.includes(row.objectType) || !row.creatureIds?.length) {
    throw new ObjectBridgeError('INVALID_DWELLING', 'Invalid dwelling row')
  }
  if (!templates || !Object.keys(templates).length) {
    throw new ObjectBridgeError(
      'MISSING_TEMPLATES',
      'Dwelling needs converted native templates',
    )
  }
  const stacks = nativeGuards(guards, resolveCreature)
  const group =
    row.objectType === COMMON_DWELLING
      ? 'core:creatureGeneratorCommon'
      : 'core:creatureGeneratorSpecial'
  const creatures = row.creatureIds.map((creature) => [
    creatureName(resolveCreature, creature),
  ])
  const type: NativeDwelling = { name, creatures, guards: stacks, templates }
  if (nativeRmg !== undefined) {
    type.rmg = randomSettings(nativeRmg)
  }
  const definition = { [group]: { types: { [objectId]: type } } }
  const source = { ...row, portraitFrame: row.portraitFrame }
  const deferred: never[] = []
  return { definition, source, deferred }
}

export function eraDwellingGuards(
  row: Pick<DwellingRow, 'creatureIds'>,
  { resolveStats, levelBase }: GuardSettings = {},
): GuardStack[] {
  if (typeof resolveStats !== 'function') {
    throw new ObjectBridgeError(
      'MISSING_RESOLVER',
      'Explicit creature stats resolver required',
    )
  }
  if (levelBase !== 0 && levelBase !== 1) {
    throw new ObjectBridgeError(
      'MISSING_LEVEL_BASE',
      'Explicit levelBase0 or1 required',
    )
  }
  const guards: GuardStack[] = []
  for (const creatureId of row.creatureIds) {
    const stats = resolveStats(creatureId)
    if (!stats) {
      throw new ObjectBridgeError(
        'UNRESOLVED_STATS',
        'No source stats for dwelling creature',
        { id: creatureId },
      )
    }
    const level = integer(stats.level, 'creature level', levelBase)
    const growth = integer(stats.growth, 'creature growth')
    if (level - levelBase >= GUARDED_LEVEL && growth > 0) {
      const amount = integer(growth * GUARD_WEEKS, 'guard amount', 1)
      guards.push({ creatureId, amount })
    }
  }
  return guards
}
