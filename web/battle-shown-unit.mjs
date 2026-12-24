const selectionRadius = 16
const unknownValue = '—'
export const isSelectedUnit = (unit, selected) =>
  !!selected &&
  Math.hypot(unit.x - selected.x, unit.y - selected.y) < selectionRadius
function detailsOf(units, shown) {
  if (!shown) return undefined
  if (shown.stackId !== undefined)
    return units.find((unit) => unit.stackId === shown.stackId)
  if (shown.id === undefined) return undefined
  return units.find((unit) => unit.id === shown.id && !unit.enemy)
}
export function shownUnits(state, selected) {
  const units = state.battleUnits ?? []
  const target = units.find((unit) => isSelectedUnit(unit, selected))
  const shown = target ?? state.activeUnit
  return { target, shown, details: detailsOf(units, shown) ?? shown }
}
function healthText(unit, french) {
  const label = french ? 'PV' : 'HP'
  const current = unit?.currentHealth ?? unit?.health
  if (current)
    return `${current}/${unit?.maximumHealth ?? unit?.health ?? current} ${label}`
  return unit?.health ? `${unit.health} ${label}` : ''
}
export function unitSubtitle({ shown, details }, placing, french) {
  const health = healthText(details, french)
  if (placing || !shown) return placing ? health : ''
  return [shown.count ? `× ${shown.count}` : '', health]
    .filter(Boolean)
    .join(' · ')
}
export function unitDisplayName(unit, french) {
  if (!unit?.commander) return unit?.name ?? ''
  return `👑 ${unit.name || (french ? 'Commandant' : 'Commander')}`
}
export function damageText({ damageMin, damageMax }, separator) {
  if (damageMin === undefined || damageMax === undefined) return unknownValue
  return damageMin === damageMax
    ? String(damageMin)
    : `${damageMin}${separator}${damageMax}`
}
export function unitStats({ shown, details }, french) {
  const attack = details?.attack ?? shown?.attack
  const defense = details?.defense ?? shown?.defense
  if (attack === undefined || defense === undefined) return []
  const speed = details?.speed ?? shown?.speed ?? unknownValue
  const damage = damageText(details ?? {}, '-')
  return [
    { title: french ? 'Attaque' : 'Attack', text: `⚔️ ${attack}` },
    { title: french ? 'Défense' : 'Defense', text: `🛡️ ${defense}` },
    { title: french ? 'Dégâts' : 'Damage', text: `💥 ${damage}` },
    { title: french ? 'Vitesse' : 'Speed', text: `💨 ${speed}` },
  ]
}
export function unitEffects(unit, french) {
  const lasting = (turns) =>
    turns <= 0 ? 'permanent' : `${turns} ${french ? 'tours' : 'rounds'}`
  return (unit?.spellEffects ?? [])
    .map(({ name, turns }) => `${name} · ${lasting(turns)}`)
    .join(' • ')
}
