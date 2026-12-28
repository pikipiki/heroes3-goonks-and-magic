const ALL_SCHOOLS = 'all'
export function filterSpellPickerEntries(spells, school, query) {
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
