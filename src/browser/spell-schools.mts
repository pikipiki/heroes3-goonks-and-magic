export const spellSchoolIds: readonly number[] = Object.freeze([-1, 0, 2, 1, 3])

export const spellSchoolIndex = (school: number | null | undefined): number =>
  spellSchoolIds.findIndex((schoolId) => schoolId === school)

export function shownSchoolIndex(school: number): number {
  return Math.max(0, spellSchoolIndex(school))
}
