const VALUE_COUNT = 22
const LEVELS = 5
const FINAL_INDEX = 69
const FIXTURE_LENGTH = 81
const FIRST_NAME = 'Summon Boat'
const FINAL_NAME = 'Air Elemental'

function spellName(index: number): string {
  if (index === 0) {
    return FIRST_NAME
  }

  return index === FINAL_INDEX ? FINAL_NAME : 'Spell' + index
}

export function source(): string[] {
  return Array.from({ length: FIXTURE_LENGTH }, (_value, index) => {
    const name = spellName(index)
    const rank = String((index % LEVELS) + 1)
    const values = Array<string>(VALUE_COUNT).fill('0')
    const fields = [
      name,
      name,
      rank,
      ' ',
      ' ',
      ' ',
      ' ',
      ...values,
      '"description',
    ]

    return fields.join('\t')
  })
}
