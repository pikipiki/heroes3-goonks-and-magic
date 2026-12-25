import type { BattleState, BattleUnit } from './battle-state.mjs'
import { getLanguage } from './locale-state.mjs'

const entities: Readonly<Record<string, string>> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
}

const escapeText = (value: unknown): string =>
  String(value ?? '').replace(/[&<>"']/g, (char) => String(entities[char]))

type Portrait = (unit: BattleUnit) => string

export function canInspectBattle(state: BattleState): boolean {
  return (
    state.mode === 'battle' &&
    state.manualControl !== false &&
    !state.autoCombat &&
    !!(state.canAct || state.canEndTactics)
  )
}

export function inspectionUnits(state: BattleState): BattleUnit[] {
  return (state.battleUnits || []).filter(
    (unit) =>
      Number.isInteger(unit.stackId) &&
      Number(unit.stackId) >= 0 &&
      Number(unit.count) > 0,
  )
}

function rosterEntry(
  unit: BattleUnit,
  portrait: Portrait,
  french: boolean,
  ready: boolean,
): string {
  const health = `${unit.currentHealth ?? unit.health ?? 0}/${unit.maximumHealth ?? unit.health ?? 0} ${french ? 'PV' : 'HP'}`

  return `<button type="button" data-inspect-stack="${unit.stackId}" ${ready ? '' : 'disabled'}>${portrait(unit)}<strong>${escapeText(unit.name)}</strong><span>× ${unit.count} · ${health}</span><small>${french ? 'Voir la fiche' : 'View details'}</small></button>`
}

const readyHelp = (french: boolean) =>
  french
    ? 'Choisis une créature pour ouvrir sa fiche. Cette action ne déplace aucune troupe et ne lance ni attaque ni sort.'
    : 'Choose a creature to open its details. Inspection does not move a unit, attack or cast a spell.'

const waitingHelp = (french: boolean) =>
  french
    ? 'Les fiches seront disponibles lorsque tu pourras jouer.'
    : 'Details are available when you can act.'

function rosterTitle(enemy: boolean, french: boolean): string {
  if (enemy) return french ? 'Ennemis' : 'Enemies'

  return french ? 'Alliés' : 'Allies'
}

export function battleInspectionMarkup(
  state: BattleState,
  portrait: Portrait = () => '',
): string {
  const french = getLanguage() === 'fr'
  const units = inspectionUnits(state)
  const ready = canInspectBattle(state)
  const help = ready ? readyHelp(french) : waitingHelp(french)
  const groups = [false, true].map((enemy) => {
    const title = rosterTitle(enemy, french)
    const roster = units
      .filter((unit) => !!unit.enemy === enemy)
      .map((unit) => rosterEntry(unit, portrait, french, ready))
      .join('')

    return `<section class="battle-inspection-group"><h3>${title}</h3><div class="battle-inspection-roster">${roster}</div></section>`
  })

  return `<p class="battle-inspection-help">${help}</p>${groups.join('')}`
}
