import { createCreaturePortraitNode } from './creature-portraits.mjs'
import {
  armySlotNumbers,
  heroArmyOf,
  heroOf,
  isFrench,
  isOwned,
  translated,
} from './hero-sheet-data.mjs'
import { createCompactCreatureStats } from './ui/data-display.mjs'
import { creatureStatsMarkup, escapeUI } from './ui/material-components.mjs'
import { readMessage } from './ui/mui-runtime.mjs'
import type { HeroSession, TroopUnit } from './hero-sheet-data.mjs'
import type { CreatureStatsUnit } from './ui/material-components.mjs'

export type TroopPortrait = (unit: TroopUnit) => string

interface ArmySlotUnit extends CreatureStatsUnit {
  readonly name?: string
  readonly count?: number
  readonly shooter?: boolean
}

interface ArmySlotOptions<Unit> {
  readonly selected?: boolean
  readonly target?: unknown
  readonly disabled?: unknown
  readonly extraClass?: string
  readonly attrs?: string
  readonly ariaLabel?: string
  readonly portrait?: (unit: Unit) => string
  readonly fr?: boolean
}

export function armySlotMarkup<Unit extends ArmySlotUnit>(
  slot: number,
  unit: Unit | null | undefined,
  {
    selected = false,
    target = false,
    disabled = false,
    extraClass = '',
    attrs = '',
    ariaLabel = '',
    portrait = () => '',
    fr: french = true,
  }: ArmySlotOptions<Unit> = {},
): string {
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

function slotPart<Tag extends 'div' | 'span' | 'strong'>(
  tagName: Tag,
  className: string,
): HTMLElementTagNameMap[Tag] {
  const part = document.createElement(tagName)
  part.className = className

  return part
}

function createEmptySlotContent(): HTMLDivElement {
  const content = slotPart('div', 'hero-army-empty-content')
  const sign = slotPart('span', 'hero-empty')
  const label = slotPart('span', 'hero-army-empty-label')
  sign.setAttribute('aria-hidden', 'true')
  sign.textContent = '＋'
  label.textContent = readMessage(
    'heroArmy.slot.empty',
    isFrench() ? 'fr' : 'en',
  )
  content.append(sign, label)

  return content
}

export function createHeroSlotContent(
  unit: TroopUnit | null,
  source: string | undefined,
): HTMLDivElement {
  if (!unit) {
    return createEmptySlotContent()
  }

  const content = slotPart('div', 'hero-army-slot-content')
  const artwork = slotPart('div', 'hero-army-slot-art')
  const count = slotPart('strong', 'hero-army-slot-count')
  const details = slotPart('div', 'hero-army-slot-info')
  const title = slotPart('div', 'hero-army-slot-title')
  const name = slotPart('span', 'hero-army-slot-name')
  const portrait = createCreaturePortraitNode(unit, source)
  count.textContent = `× ${unit.count}`
  name.textContent = unit.name
  title.append(name)
  if (unit.shooter) {
    const badge = slotPart('span', 'hero-army-shooter-badge')
    badge.title = readMessage('heroArmy.slot.ranged', isFrench() ? 'fr' : 'en')
    badge.textContent = '🏹'
    title.append(badge)
  }

  artwork.append(portrait, count)
  details.append(title, createCompactCreatureStats(unit))
  content.append(artwork, details)

  return content
}

export const troopsOf = (session: HeroSession) => {
  const slots = heroArmyOf(session)?.slots || []

  return armySlotNumbers.map((slot) => slots[slot] || null)
}

export const isArmyTarget = (session: HeroSession, slot: number): boolean =>
  isOwned(heroOf(session)) &&
  !!session.state.turn &&
  session.armySlot !== null &&
  session.armySlot !== slot

export const heroSlotMarkup = (
  session: HeroSession,
  slot: number,
  unit: TroopUnit | null,
  portrait: TroopPortrait,
): string =>
  armySlotMarkup(slot, unit, {
    selected: session.armySlot === slot,
    target: isArmyTarget(session, slot),
    attrs: `data-army-slot="${slot}"`,
    portrait,
    fr: isFrench(),
  })

export const cannotUpgrade = (session: HeroSession): boolean =>
  !session.state.turn ||
  !isOwned(heroOf(session)) ||
  !troopsOf(session).some(Boolean)

export const cannotSplit = (
  session: HeroSession,
  unit: TroopUnit | null,
): boolean =>
  !isOwned(heroOf(session)) || !unit || unit.count < 2 || !session.state.turn

export function armyMarkup(
  session: HeroSession,
  portrait: TroopPortrait,
): string {
  const slots = troopsOf(session).map((unit, slot) =>
    heroSlotMarkup(session, slot, unit, portrait),
  )

  return `<div class="hero-army-panel">
   <div class="hero-army-slots">
    ${slots.join('')}
   </div>
   <button class="army-upgrade-all" data-hero-upgrade-all ${cannotUpgrade(session) ? 'disabled' : ''}><img src="./web/h3-theme/troops.svg" alt="" aria-hidden="true"><span>${translated('Upgrade all', 'Tout améliorer')}</span></button>
  </div>`
}

export function armyDockMarkup(
  session: HeroSession,
  unit: TroopUnit | null,
): string {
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
