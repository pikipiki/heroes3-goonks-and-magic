import {
  armySlotNumbers,
  heroArmyOf,
  heroOf,
  isFrench,
  isOwned,
  translated,
} from './hero-sheet-data.mjs'
import { creatureStatsMarkup, escapeUI } from './ui/material-components.mjs'
import { readMessage } from './ui/mui-runtime.mjs'
const ARMY_UPGRADE_ICON = './web/h3-theme/troops.svg'
export function armySlotMarkup(
  slot,
  unit,
  {
    selected = false,
    target = false,
    disabled = false,
    extraClass = '',
    attrs = '',
    ariaLabel = '',
    portrait = () => '',
    fr: french = true,
  } = {},
) {
  const place = slot + 1
  const state = `${target ? ' can-target' : ''}${extraClass ? ` ${extraClass}` : ''}`
  const locked = disabled ? ' disabled' : ''
  if (!unit) {
    const empty = readMessage('heroArmy.slot.empty', french ? 'fr' : 'en')
    const label =
      ariaLabel ||
      (french ? `Emplacement libre #${place}` : `Empty slot #${place}`)
    return `<button type="button" class="hero-army-slot hero-army-empty${state}" ${attrs} aria-pressed="false" aria-label="${label}"${locked}>
   <span class="hero-army-slot-num">#${place}</span>
   <div class="hero-army-empty-content">
    <span class="hero-empty" aria-hidden="true">＋</span>
    <span class="hero-army-empty-label">${escapeUI(empty)}</span>
   </div>
  </button>`
  }
  const label = ariaLabel || escapeUI(`${unit.name} × ${unit.count}`)
  const ranged = readMessage('heroArmy.slot.ranged', french ? 'fr' : 'en')
  return `<button type="button" class="hero-army-slot${selected ? ' selected' : ''}${state}" ${attrs} aria-pressed="${selected}" aria-label="${label}"${locked}>
  <span class="hero-army-slot-num">#${place}</span>
  <div class="hero-army-slot-content">
   <div class="hero-army-slot-art">
    ${portrait(unit)}
    <strong class="hero-army-slot-count">× ${unit.count}</strong>
   </div>
   <div class="hero-army-slot-info">
    <div class="hero-army-slot-title">
     <span class="hero-army-slot-name">${escapeUI(unit.name)}</span>
     ${unit.shooter ? `<span class="hero-army-shooter-badge" title="${escapeUI(ranged)}">🏹</span>` : ''}
    </div>
    ${creatureStatsMarkup(unit, { compact: true })}
   </div>
  </div>
 </button>`
}
export const troopsOf = (session) => {
  const slots = heroArmyOf(session)?.slots || []
  return armySlotNumbers.map((slot) => slots[slot] || null)
}
export const isArmyTarget = (session, slot) =>
  isOwned(heroOf(session)) &&
  !!session.state.turn &&
  session.armySlot !== null &&
  session.armySlot !== slot
export const cannotUpgrade = (session) =>
  !session.state.turn ||
  !isOwned(heroOf(session)) ||
  !troopsOf(session).some(Boolean)
export const cannotSplit = (session, unit) =>
  !isOwned(heroOf(session)) || !unit || unit.count < 2 || !session.state.turn
export function heroSlotLabel(unit, slot) {
  if (unit) {
    return `${unit.name} × ${unit.count}`
  }
  const place = String(slot + 1)
  const label = readMessage(
    'heroArmy.slot.emptyPosition',
    isFrench() ? 'fr' : 'en',
  )
  return label.replace('{position}', place)
}
function createArmyUpgradeButton(session) {
  const upgrade = document.createElement('button')
  const image = document.createElement('img')
  const label = document.createElement('span')
  upgrade.className = 'army-upgrade-all'
  upgrade.type = 'button'
  upgrade.toggleAttribute('data-hero-upgrade-all', true)
  upgrade.disabled = cannotUpgrade(session)
  image.src = ARMY_UPGRADE_ICON
  image.alt = ''
  image.setAttribute('aria-hidden', 'true')
  label.textContent = readMessage(
    'heroArmy.upgradeAll',
    isFrench() ? 'fr' : 'en',
  )
  upgrade.append(image, label)
  return upgrade
}
export function createHeroArmyPanel(session) {
  const panel = document.createElement('div')
  const slots = document.createElement('div')
  panel.className = 'hero-army-panel'
  slots.className = 'hero-army-slots'
  panel.append(slots, createArmyUpgradeButton(session))
  return panel
}
export function armyDockMarkup(session, unit) {
  const { splitActive, state } = session
  const equipment = state.troopEquipment
    ? `<button type="button" data-hero-troop-equipment title="${translated('Equip a troop with an item from your backpack', 'Équiper une troupe avec un objet du sac')}">${translated('Troop items', 'Objets de troupe')}</button>`
    : ''
  const manage = isOwned(heroOf(session))
    ? `<button type="button" data-hero-manage-troops ${!unit || !state.turn ? 'disabled' : ''}>${translated('Manage troop', 'Gérer la troupe')}</button>`
    : ''
  return `
    <div class="hero-army-dock-tools">
     ${equipment}
     ${manage}
     <label class="hero-army-split-toggle">
      <input type="checkbox" id="hero-army-split" ${splitActive ? 'checked' : ''} ${cannotSplit(session, unit) ? 'disabled' : ''}>
      <span>${translated('Split', 'Scinder')}</span>
     </label>
     <div class="ui-action-group hero-army-dock__details"><button type="button" class="hero-army-details-btn" data-hero-army-details ${unit ? '' : 'disabled'} title="${translated('View creature details', 'Voir la fiche détaillée de la créature')}">${translated('🔍 Details', '🔍 Fiche')}</button></div>
    </div>
   `
}
