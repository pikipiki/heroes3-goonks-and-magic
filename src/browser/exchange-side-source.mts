import { isTroop, selectedLimit, showsTroops } from './exchange-data.mjs'
import { labelOf, slotNode } from './exchange-slot-markup.mjs'
import { createChipSource } from './ui/material-components.mjs'

import type { ExchangeHero } from './exchange-data.mjs'
import type { DrawnExchange } from './exchange-inventory-source.types.mjs'

const MAX_ARMY_SLOTS = 7
const FACE_WIDTH = 48
const FACE_HEIGHT = 56

function artifactGroup(
  screen: DrawnExchange,
  { slots }: ExchangeHero,
  side: number,
  backpack: boolean,
): HTMLElement[] {
  const messageKey = backpack ? 'exchange.backpack' : 'exchange.equippedItems'
  const heading = document.createElement('h4')
  heading.textContent = labelOf(screen, messageKey)
  const visible = slots.filter(
    (slot) =>
      slot.backpack === backpack &&
      (slot.name || selectedLimit(screen.session, side, slot) > 0),
  )
  if (visible.length) {
    const items = visible.map((slot) => slotNode(screen, slot, side))

    return [heading, ...items]
  }

  const empty = document.createElement('p')
  empty.className = 'exchange-empty'
  empty.textContent = labelOf(screen, 'exchange.noItems')

  return [heading, empty]
}

function badgeLabel(
  screen: DrawnExchange,
  { withdrawAllowed }: ExchangeHero,
  side: number,
  occupied: number,
): string | null {
  const { session } = screen
  if (!showsTroops(session)) {
    return null
  }

  if (session.joining && side === 0) {
    return occupied ? null : labelOf(screen, 'exchange.joined')
  }

  if (session.joining) {
    const full =
      occupied >= MAX_ARMY_SLOTS ? labelOf(screen, 'exchange.full') : ''

    return `${occupied}/${MAX_ARMY_SLOTS}${full}`
  }

  return withdrawAllowed === false
    ? labelOf(screen, 'exchange.withdrawalLocked')
    : null
}

function portraitFace(side: number): HTMLCanvasElement {
  const face = document.createElement('canvas')
  face.className = 'exchange-face'
  face.width = FACE_WIDTH
  face.height = FACE_HEIGHT
  face.dataset['exchangeFace'] = String(side)
  face.setAttribute('aria-hidden', 'true')

  return face
}

function inventoryHeading(
  screen: DrawnExchange,
  hero: ExchangeHero,
  side: number,
  occupied: number,
  pool: boolean,
): HTMLElement {
  const heading = document.createElement('header')
  if (hero.portrait?.w) {
    heading.append(portraitFace(side))
  }

  const title = document.createElement('h3')
  title.textContent = pool
    ? labelOf(screen, 'exchange.joiningCreatures')
    : (hero.name ?? '')
  heading.append(title)
  const label = badgeLabel(screen, hero, side, occupied)
  if (label !== null) {
    heading.append(createChipSource(label))
  }

  return heading
}

export function sideNode(
  screen: DrawnExchange,
  hero: ExchangeHero,
  side: number,
): HTMLElement {
  const troops = showsTroops(screen.session)
  const joining = screen.session.joining && side === 0
  const pool = troops && joining
  const occupied = hero.roster.filter(isTroop)
  const inventory = document.createElement('section')
  inventory.className = 'exchange-inventory'
  inventory.classList.toggle('exchange-joining-pool', pool)
  inventory.setAttribute('aria-label', hero.name ?? '')
  inventory.append(inventoryHeading(screen, hero, side, occupied.length, pool))
  if (troops) {
    const waiting = occupied.length ? occupied : hero.roster.slice(0, 1)
    const roster = pool ? waiting : hero.roster
    const list = document.createElement('div')
    list.className = pool
      ? 'exchange-joining-list'
      : 'exchange-troop-grid hero-army-slots'
    list.append(...roster.map((slot) => slotNode(screen, slot, side)))
    inventory.append(list)
  } else {
    inventory.append(...artifactGroup(screen, hero, side, false))
    inventory.append(...artifactGroup(screen, hero, side, true))
  }

  return inventory
}
