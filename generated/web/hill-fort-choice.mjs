const RUNNING = 'running'
export const EMPTY_CHOICE = {
  selected: [],
  confirming: false,
  pending: null,
  outcome: null,
}
export function upgradableTroops({ units }) {
  return units.filter(({ available }) => available)
}
export function toggleTroop({ selected }, slot) {
  return selected.includes(slot)
    ? selected.filter((chosen) => chosen !== slot)
    : [...selected, slot]
}
export function toggleAllTroops({ fort, selected }) {
  const slots = upgradableTroops(fort.hillFort).map(({ slot }) => slot)
  return selected.length === slots.length ? [] : slots
}
export function selectionMask(selected) {
  return selected.reduce((mask, slot) => mask | (1 << slot), 0)
}
function answerTo({ hillFort, hillFortOperation }, pending) {
  if (
    hillFortOperation?.hash === pending &&
    hillFortOperation.armyId === hillFort.armyId &&
    hillFortOperation.status !== RUNNING
  ) {
    return hillFortOperation
  }
  return null
}
export function choiceAfter(session, next) {
  const { fort, pending, outcome } = session
  if (pending === null) {
    return fort.hillFort.hash === next.hillFort.hash
      ? session
      : { ...EMPTY_CHOICE, outcome }
  }
  const answer = answerTo(next, pending)
  return answer ? { ...EMPTY_CHOICE, outcome: answer } : session
}
