import { getLanguage } from './locale-state.mjs'
export const isActiveView = ({ mode }) =>
  mode === 'fort' || mode === 'recruit' || mode === 'creature'
export const shownUnit = (state) =>
  state.mode === 'creature' ? state.creatureUnit : state.recruitUnit
export const recruitChoices = ({ previewUnits }, unit) =>
  previewUnits?.length ? previewUnits : [unit]
const inspectionValues = (unit) => [
  unit?.count,
  unit?.experienceRank,
  unit?.experiencePerUnit,
  unit?.experienceEnabled,
  unit?.experienceToNextRank,
  unit?.experienceBonuses,
  unit?.experienceRanks,
  unit?.shooter,
  unit?.description,
  unit?.abilities,
  unit?.nativeFlags,
  unit?.attack,
  unit?.defense,
  unit?.damageMin,
  unit?.damageMax,
  unit?.health,
  unit?.speed,
  unit?.inCombat,
  unit?.spellEffects,
  unit?.currentHealth,
  unit?.remainingShots,
  unit?.remainingRetaliations,
]
export function viewSignature(state, unit) {
  const language = getLanguage()
  if (state.mode === 'fort') return JSON.stringify(['fort', language])
  if (state.mode === 'recruit')
    return JSON.stringify([
      'recruit',
      language,
      recruitChoices(state, unit).map((choice) => [
        choice?.id,
        choice?.name,
        choice?.upgradeRank,
      ]),
    ])
  return JSON.stringify([
    state.mode,
    unit?.id,
    (state.previewUnits || []).map(({ id: unitId }) => unitId),
    (state.fortRows || []).map(({ id: unitId, built }) => [unitId, built]),
    ...inspectionValues(unit),
    language,
    (state.creatureUpgrades || []).map(({ id: unitId, cost, affordable }) => [
      unitId,
      cost,
      affordable,
    ]),
  ])
}
