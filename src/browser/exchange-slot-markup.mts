import { adviceTriggerMarkup } from './creature-advice-dialog.mjs'
import { adviseCreatureExchange } from './creature-exchange-advisor.mjs'
import {
  heroAt,
  isTroop,
  selectedLimit,
  showsTroops,
} from './exchange-data.mjs'
import type {
  ExchangeChoice,
  ExchangeHero,
  ExchangeItem,
  ExchangeSession,
} from './exchange-data.mjs'
import { armySlotMarkup } from './hero-army-markup.mjs'
import { equipmentSlotNames } from './hero-artifact-markup.mjs'
import { chipMarkup, escapeUI } from './ui/material-components.mjs'

export interface ExchangeScreen {
  readonly session: ExchangeSession
  readonly french: boolean
  readonly portrait: (unit: ExchangeItem) => string
}

export interface DrawnExchange extends ExchangeScreen {
  readonly choice: ExchangeChoice
}

interface SlotState {
  readonly side: number
  readonly compatible: boolean
  readonly current: boolean
  readonly disabled: boolean
  readonly label: string
}

export const translate = (
  { french }: Pick<ExchangeScreen, 'french'>,
  frenchText: string,
  englishText: string,
): string => (french ? frenchText : englishText)

export const slotName = (
  screen: ExchangeScreen,
  { backpack, slot }: ExchangeItem,
): string =>
  backpack
    ? translate(screen, 'Sac à dos', 'Backpack')
    : equipmentSlotNames[slot] || translate(screen, 'Équipement', 'Equipment')

function emptyLabel(screen: ExchangeScreen, item: ExchangeItem) {
  if (showsTroops(screen.session))
    return translate(screen, 'Emplacement vide', 'Empty slot')

  return item.backpack
    ? translate(screen, 'Déposer dans le sac', 'Place in backpack')
    : slotName(screen, item)
}

function readSlot(
  screen: DrawnExchange,
  slot: ExchangeItem,
  side: number,
): SlotState {
  const { choice, session } = screen
  const { item, target } = choice
  const { joining, pending, source } = session
  const blockedSelfSwap =
    joining && source?.side === 1 && side === 1 && !!slot.name
  const compatible = !blockedSelfSwap && selectedLimit(session, side, slot) > 0
  const unreachable = !!item && source?.side !== side && !compatible
  const foreign = showsTroops(session) && !item && !heroAt(session, side).owned

  return {
    side,
    compatible,
    current: item === slot || target === slot,
    disabled:
      !!pending || unreachable || (!slot.name && !compatible) || foreign,
    label: slot.name || emptyLabel(screen, slot),
  }
}

function joinedMarkup(
  screen: DrawnExchange,
  slot: ExchangeItem,
  { compatible, current, side }: SlotState,
) {
  const { lastJoiningName, pending } = screen.session
  const name = escapeUI(lastJoiningName)
  const joined = lastJoiningName
    ? translate(
        screen,
        `${name} va rejoindre votre armée`,
        `${name} will join your army`,
      )
    : translate(
        screen,
        'La troupe va rejoindre votre armée',
        'Unit will join your army',
      )

  return `<button type="button" aria-label="${escapeUI(heroAt(screen.session, side).name)}, ${joined}" class="exchange-slot hero-army-slot exchange-joining-card exchange-joining-done${compatible ? ' can-receive can-target' : ''}" data-exchange-slot="${side}:${slot.slot}" aria-pressed="${current}"${pending ? ' disabled' : ''}>
      <div class="exchange-joining-done-body">
       <span class="exchange-joining-done-icon" aria-hidden="true">✓</span>
       <div class="exchange-joining-done-text">
        <strong>${joined}</strong>
        <small>${translate(screen, 'Fermez (✕) pour continuer ou réorganisez vos troupes.', 'Close (✕) to continue or rearrange your army.')}</small>
       </div>
      </div>
     </button>`
}

function troopMarkup(
  screen: DrawnExchange,
  slot: ExchangeItem,
  state: SlotState,
) {
  const { french, portrait, session } = screen
  const { compatible, current, disabled, label, side } = state
  const joiningCard = session.joining && side === 0
  const card = armySlotMarkup(slot.slot, slot.name ? slot : null, {
    selected: current,
    target: compatible,
    disabled,
    extraClass: `exchange-slot${compatible ? ' can-receive' : ''}${joiningCard ? ' exchange-joining-card' : ''}`,
    attrs: `data-exchange-slot="${side}:${slot.slot}"`,
    ariaLabel: `${escapeUI(heroAt(session, side).name)}, ${escapeUI(label)}${slot.name ? `, ${slot.count}` : ''}`,
    portrait,
    fr: french,
  })
  if (side !== 0 || !isTroop(slot)) return card

  const advice = adviseCreatureExchange(
    slot,
    heroAt(session, 1).roster,
    french ? 'fr' : 'en',
  )
  if (!advice) return card

  const attrs = `data-exchange-advice="${side}:${slot.slot}"`

  return `<div class="exchange-slot-cell">${card}${adviceTriggerMarkup({ unit: slot, advice, attrs })}</div>`
}

function artifactMarkup(
  screen: DrawnExchange,
  slot: ExchangeItem,
  { compatible, current, disabled, label, side }: SlotState,
) {
  const worn = !slot.backpack && slot.name

  return `<button type="button" aria-label="${escapeUI(heroAt(screen.session, side).name)}, ${escapeUI(label)}" class="exchange-slot${compatible ? ' can-receive' : ''}" data-exchange-slot="${side}:${slot.slot}"
    aria-pressed="${current}" ${disabled ? 'disabled' : ''}>
    ${slot.name ? `<canvas width="64" height="64" data-artifact-icon="${slot.icon}" aria-hidden="true"></canvas>` : '<span aria-hidden="true">＋</span>'}
    <span class="${worn ? 'ui-visually-hidden' : ''}"><strong>${escapeUI(label)}</strong>
    ${worn ? `<small>${escapeUI(slotName(screen, slot))}</small>` : ''}</span>
   </button>`
}

function slotMarkup(screen: DrawnExchange, slot: ExchangeItem, side: number) {
  const { session } = screen
  const state = readSlot(screen, slot, side)
  if (!showsTroops(session)) return artifactMarkup(screen, slot, state)

  return session.joining && side === 0 && !slot.name
    ? joinedMarkup(screen, slot, state)
    : troopMarkup(screen, slot, state)
}

function artifactGroup(
  screen: DrawnExchange,
  { slots }: ExchangeHero,
  side: number,
  backpack: boolean,
) {
  const label = backpack
    ? translate(screen, 'Sac à dos', 'Backpack')
    : translate(screen, 'Objets équipés', 'Equipped items')
  const visible = slots.filter(
    (slot) =>
      slot.backpack === backpack &&
      (slot.name || selectedLimit(screen.session, side, slot) > 0),
  )
  const content = visible.length
    ? visible.map((slot) => slotMarkup(screen, slot, side)).join('')
    : `<p class="exchange-empty">${translate(screen, 'Aucun objet', 'No items')}</p>`

  return `<h4>${label}</h4>${content}`
}

function badgeMarkup(
  screen: DrawnExchange,
  { withdrawAllowed }: ExchangeHero,
  side: number,
  occupied: number,
) {
  const { session } = screen
  if (!showsTroops(session)) return ''

  if (session.joining && side === 0)
    return occupied
      ? ''
      : chipMarkup({ label: translate(screen, 'Accueillie', 'Joined') })

  if (session.joining) {
    const full = occupied >= 7 ? translate(screen, ' pleins', ' full') : ''

    return chipMarkup({ label: `${occupied}/7${full}` })
  }

  if (withdrawAllowed !== false) return ''

  const label = translate(screen, 'Retrait verrouillé', 'Withdrawal locked')

  return chipMarkup({ label })
}

export function sideMarkup(
  screen: DrawnExchange,
  hero: ExchangeHero,
  side: number,
): string {
  const { session } = screen
  const troops = showsTroops(session)
  const pool = troops && session.joining && side === 0
  const occupied = hero.roster.filter(isTroop)
  const waiting = occupied.length ? occupied : hero.roster.slice(0, 1)
  const roster = pool ? waiting : hero.roster
  const face = hero.portrait?.w
    ? `<canvas class="exchange-face" width="48" height="56" data-exchange-face="${side}" aria-hidden="true"></canvas>`
    : ''
  const title = pool
    ? translate(screen, 'Créatures prêtes à rejoindre', 'Joining creatures')
    : hero.name
  const content = troops
    ? `<div class="${pool ? 'exchange-joining-list' : 'exchange-troop-grid hero-army-slots'}">${roster.map((slot) => slotMarkup(screen, slot, side)).join('')}</div>`
    : artifactGroup(screen, hero, side, false) +
      artifactGroup(screen, hero, side, true)

  return `<section class="exchange-inventory${pool ? ' exchange-joining-pool' : ''}" aria-label="${escapeUI(hero.name)}">
    <header>${face}
    <h3>${escapeUI(title)}</h3>${badgeMarkup(screen, hero, side, occupied.length)}</header>
    ${content}
   </section>`
}
