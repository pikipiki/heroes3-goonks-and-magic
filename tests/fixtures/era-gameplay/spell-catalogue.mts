import type { SpellDescriptor } from './spell-catalogue.types.mts'

const FIRST_VALUE = 7
const DESCRIPTION = 29
const LEVELS = 5
const SPELL_COUNT = 70
const FINAL_INDEX = SPELL_COUNT - 1
const FIRST_NAME = 'Summon Boat'
const FINAL_NAME = 'Air Elemental'
const INVALID_SEQUENCE =
  'SPTRAITS source identity or row sequence is incomplete'

function isNumberColumn(value: string): boolean {
  return /^-?\d+$/u.test(value.trim())
}

function descriptor(line: string, index: number): SpellDescriptor | undefined {
  const columns = line.split('\t')
  const [name, shortName, rank] = columns
  const header = name && shortName
  const enoughColumns = columns.length >= DESCRIPTION && rank !== undefined
  if (!header || !enoughColumns) {
    return undefined
  }

  const values = columns.slice(FIRST_VALUE, DESCRIPTION)
  if (!/^\d+$/u.test(rank) || !values.every(isNumberColumn)) {
    return undefined
  }

  const level = Number(rank)
  if (level < 0 || level > LEVELS) {
    throw Error('Invalid source spell level')
  }

  return { id: index, name, level }
}

export function readSpellCatalogue(text: string): SpellDescriptor[] {
  const rows: SpellDescriptor[] = []
  for (const line of text.split(/\r?\n/u)) {
    const spell = descriptor(line, rows.length)
    if (spell) {
      rows.push(spell)
    }
  }

  const complete = rows.length >= SPELL_COUNT && rows[0]?.name === FIRST_NAME
  if (!complete || rows[FINAL_INDEX]?.name !== FINAL_NAME) {
    throw Error(INVALID_SEQUENCE)
  }

  return rows.slice(0, SPELL_COUNT)
}
