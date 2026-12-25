export const spellSchoolIds = Object.freeze([-1, 0, 2, 1, 3])
export const spellSchoolIndex = (school) =>
  spellSchoolIds.findIndex((schoolId) => schoolId === school)
export function shownSchoolIndex(school) {
  return Math.max(0, spellSchoolIndex(school))
}
