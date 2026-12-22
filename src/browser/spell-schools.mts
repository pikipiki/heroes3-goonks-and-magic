export const spellSchoolIds: readonly number[] = Object.freeze([-1, 0, 2, 1, 3])
export const spellSchoolIndex = (school: number): number =>
  spellSchoolIds.indexOf(school)
