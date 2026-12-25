export const SOURCE_SULFIDE_CONTRACT = 'source-sulfide-dragon-v1'
export const SULFIDE_REGENERATION: readonly number[] = Object.freeze([
  0, 0, 0, 0, 25, 50, 75, 125, 250, 250, 250,
])
const reviewedFields: Readonly<Record<string, number>> = {
  ResGen_Type: 3,
  ResGen_Amount: 1,
  Flags: -2147483493,
  Level: 6,
  'Spell effect': 8,
  'Attack effect': 4,
  'Resistance effect': 15,
  Fearless: 1,
  Sktransformer: 68,
  Poison: 100,
  Aging: 100,
  Paralyze: 100,
  ParalyzeChance: 3,
  isHellHydra: 1,
}

interface SulfideAbility {
  readonly type: string
  readonly subtype: string
  readonly val: number
}

export interface SulfideOptions {
  readonly sourceId?: number | undefined
  readonly contract?: string | undefined
  readonly resolveSpell?:
    ((spell: number) => string | null | undefined) | undefined
}
const reviewedCreature = 339
const statusPower = 100
const regenerationChance = 50
const toxicSpells: readonly number[] = [71, 73, 74, 80]

function readRows(text: string): string[][] {
  return text
    .trim()
    .split(/\r?\n/)
    .map((line: string) => line.split('=').map((cell: string) => cell.trim()))
}

function isReviewed(name: string, value: string | undefined): boolean {
  if (!Object.hasOwn(reviewedFields, name)) return false

  return Number(value) === reviewedFields[name]
}

function checkRows(rows: string[][]): void {
  if (rows.length !== Object.keys(reviewedFields).length)
    throw Error('Unreviewed source339 CFG')

  const names = rows.map(([name]) => name)
  if (new Set(names).size !== rows.length)
    throw Error('Unreviewed source339 CFG')

  for (const cells of rows) {
    const [name = '', value] = cells
    if (!isReviewed(name, value)) throw Error('Unreviewed source339 CFG')
  }
}

function resolveAbilities(
  resolveSpell?: ((spell: number) => string | null | undefined) | undefined,
): Record<string, SulfideAbility> {
  const abilities: Record<string, SulfideAbility> = {}
  for (const spell of toxicSpells) {
    const key = resolveSpell?.(spell)
    if (!key?.includes(':')) throw Error('Unresolved Toxic15 spell' + spell)

    abilities['sourceToxic' + spell] = {
      type: 'SPELL_IMMUNITY',
      subtype: key,
      val: 0,
    }
  }

  return abilities
}

export function reviewedSulfide(
  text: string,
  { sourceId, contract, resolveSpell }: SulfideOptions = {},
) {
  if (sourceId !== reviewedCreature || contract !== SOURCE_SULFIDE_CONTRACT)
    throw Error('Explicit whole339 contract required')

  const rows = readRows(text)
  checkRows(rows)
  const abilities = resolveAbilities(resolveSpell)

  return {
    abilities,
    consumedKeys: [
      'ResGen_Type',
      'ResGen_Amount',
      'Spell effect',
      'Attack effect',
      'Resistance effect',
      'Poison',
      'Aging',
      'Paralyze',
      'ParalyzeChance',
      'isHellHydra',
    ],
    featurePolicy: { schemaVersion: 1, creature: 'tum-era:eraCreature339' },
    runtime: {
      dailyResources: {
        resource: 'core:sulfur',
        amount: 1,
        goldPerCreature: 0,
      },
    },
    source: {
      statusPower,
      statusMastery: 1,
      paralysisRoll: '3>Randint(0,100)',
      acidProc: 'Randint(1,19)<=20, consumed even guaranteed',
      regeneration: {
        chancePercent: regenerationChance,
        values: [...SULFIDE_REGENERATION],
      },
      scope:
        'Primary6/7 and normalretal only; no genericintrinsicAge eligibility substitution',
    },
  }
}
