const ALL_SCHOOLS = 'all'

export function filterSpellPickerEntries<
  Spell extends { school?: string; name: string },
>(
  spells: readonly Spell[],
  school: string | null | undefined,
  query: string,
): Spell[] {
  const normalizedQuery = query.toLocaleLowerCase()

  return spells.filter((spell) => {
    const matchesSchool =
      !school || school === ALL_SCHOOLS || spell.school === school
    const matchesQuery = spell.name
      .toLocaleLowerCase()
      .includes(normalizedQuery)

    return matchesSchool && matchesQuery
  })
}
