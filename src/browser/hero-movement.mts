import { elementOf } from './press-target.mjs'
import {
  disposeMaterialRoot,
  showHeroRosterScrollButton,
} from './ui/mui-runtime.mjs'
import { createButtonSource } from './ui/render.mjs'

interface MovingHero {
  readonly id?: unknown
  readonly index?: unknown
  readonly name?: unknown
  readonly movement?: unknown
  readonly movementLimit?: unknown
  readonly mana?: unknown
  readonly manaLimit?: unknown
  readonly hasSpellbook?: unknown
}

export interface HeroRosterState {
  readonly turn?: unknown
  readonly heroes?: readonly MovingHero[]
  readonly heroId?: unknown
  readonly heroName?: unknown
  readonly movement?: unknown
  readonly heroMana?: unknown
  readonly heroManaLimit?: unknown
  readonly heroHasSpellbook?: unknown
}

interface RosterText {
  readonly locale: string
  readonly unit: string
  readonly label: string
  readonly previous: string
  readonly next: string
}

type MovementBand = 'empty' | 'low' | 'medium' | 'high'

const french: RosterText = {
  locale: 'fr-FR',
  unit: 'M',
  label: 'Déplacements et magie restants des héros',
  previous: 'Héros précédents',
  next: 'Héros suivants',
}
const english: RosterText = {
  locale: 'en-US',
  unit: 'MP',
  label: 'Heroes’ remaining movement and mana',
  previous: 'Previous heroes',
  next: 'More heroes',
}

const isFiniteNumber = (value: unknown): value is number =>
  Number.isFinite(value)

const wholePoints = (value: number) => Math.max(0, Math.floor(value))

export function heroManaText(
  mana: unknown,
  limit: unknown,
  language = 'en',
): string {
  if (!isFiniteNumber(mana)) return ''

  const label = language === 'fr' ? 'Magie' : 'Mana'
  const maximum = isFiniteNumber(limit) ? `/${wholePoints(limit)}` : ''

  return `${label} ${wholePoints(mana)}${maximum}`
}

export function movementBand(hero: MovingHero): MovementBand {
  const points = Math.max(0, Number(hero.movement) || 0)
  const limit = Number(hero.movementLimit)
  if (points === 0) return 'empty'

  if (points >= (limit > 0 ? limit * 0.5 : 1000)) return 'high'

  return points >= (limit > 0 ? limit * 0.2 : 400) ? 'medium' : 'low'
}

function magicStatus(
  hero: MovingHero,
  language: string,
): HTMLSpanElement | null {
  const mana = heroManaText(hero.mana, hero.manaLimit, language)
  const noBook = hero.hasSpellbook === false
  if (!mana && !noBook) {
    return null
  }

  const status = document.createElement('span')
  status.className = 'hero-magic-status'
  if (mana) {
    const points = document.createElement('span')
    points.className = 'hero-mana'
    points.textContent = mana
    status.append(points)
  }

  if (noBook) {
    const missing = document.createElement('span')
    missing.className = 'hero-no-spellbook'
    missing.textContent = language === 'fr' ? 'Sans grimoire' : 'No spellbook'
    status.append(missing)
  }

  return status
}

function rosterOf(state: HeroRosterState): readonly MovingHero[] {
  if (state.heroes?.length) return state.heroes

  if (!state.heroName) return []

  return [
    {
      name: state.heroName,
      movement: state.movement,
      mana: state.heroMana,
      manaLimit: state.heroManaLimit,
      hasSpellbook: state.heroHasSpellbook,
    },
  ]
}

const isSelected = (hero: MovingHero, state: HeroRosterState) =>
  Number.isInteger(hero.id) && Number.isInteger(state.heroId)
    ? hero.id === state.heroId
    : hero.name === state.heroName

function rosterRow(
  hero: MovingHero,
  index: number,
  selected: boolean,
  disabled: boolean,
  language: string,
  text: RosterText,
): HTMLLIElement {
  const position = Number.isInteger(hero.index) ? hero.index : index
  const points = isFiniteNumber(hero.movement)
    ? wholePoints(hero.movement)
    : null
  const shown = points === null ? '—' : points.toLocaleString(text.locale)
  const row = document.createElement('li')
  row.dataset['heroRow'] = String(position)
  row.dataset['movementBand'] = movementBand(hero)
  row.className = 'hero-movement-item'
  row.classList.toggle('is-active', selected)
  row.classList.toggle('is-exhausted', points === 0)
  const button = createButtonSource(disabled)
  button.dataset['heroIndex'] = String(position)
  button.setAttribute('aria-pressed', String(selected))
  const name = document.createElement('strong')
  name.setAttribute('translate', 'no')
  name.textContent = String(hero.name ?? '')
  const movement = document.createElement('span')
  movement.textContent = `${shown} ${text.unit}`
  button.append(name, movement)
  const magic = magicStatus(hero, language)
  if (magic) {
    button.append(magic)
  }

  row.append(button)

  return row
}

function scrollSlot(direction: string, label: string): HTMLSpanElement {
  const slot = document.createElement('span')
  slot.className = 'hero-movement-summary__scroll-slot'
  slot.dataset['heroScrollSlot'] = direction
  slot.dataset['heroScrollLabel'] = label

  return slot
}

export function heroMovementNode(
  state: HeroRosterState,
  language = 'en',
): HTMLElement | null {
  const heroes = rosterOf(state)
  if (!heroes.length) {
    return null
  }

  const text = language === 'fr' ? french : english
  const selected = heroes.findIndex((hero) => isSelected(hero, state))
  const solo = heroes.length <= 1
  const disabled = !state.turn || solo
  const rows = heroes.map((hero, index) =>
    rosterRow(hero, index, index === selected, disabled, language, text),
  )
  const list = document.createElement('ul')
  list.className = 'hero-movement-list'
  list.append(...rows)
  const summary = document.createElement('section')
  summary.className = 'hero-movement-summary'
  summary.dataset['ui'] = 'hero-movement'
  summary.dataset['heroSolo'] = String(solo)
  summary.setAttribute('aria-label', text.label)
  summary.append(
    scrollSlot('-1', text.previous),
    list,
    scrollSlot('1', text.next),
  )

  return summary
}

function removeArrow(list: Element, slot: HTMLElement) {
  const focused = slot.contains(slot.ownerDocument.activeElement)
  disposeMaterialRoot(slot, false)
  if (focused)
    list
      .querySelector<HTMLElement>('[aria-pressed=true]:not(:disabled)')
      ?.focus({ preventScroll: true })
}

function mountArrow(
  slot: HTMLElement,
  previous: boolean,
  disabled: boolean,
): void {
  const direction = previous ? -1 : 1
  const label = slot.dataset['heroScrollLabel'] ?? ''

  showHeroRosterScrollButton(slot, { direction, label, disabled })
}

function paintRosterScroll(
  list: Element,
  frame: Element,
  slots: readonly HTMLElement[],
) {
  const furthest = list.scrollWidth - list.clientWidth
  const overflow = list.scrollWidth - frame.clientWidth
  let mounted = false
  for (const slot of slots) {
    const arrow = slot.querySelector('button')
    if (overflow < 2) {
      if (arrow) removeArrow(list, slot)

      continue
    }

    const previous = slot.dataset['heroScrollSlot'] === '-1'
    const disabled = previous
      ? list.scrollLeft < 2
      : list.scrollLeft >= furthest - 2
    if (arrow) arrow.disabled = disabled
    else {
      mountArrow(slot, previous, disabled)
      mounted = true
    }
  }

  if (mounted) paintRosterScroll(list, frame, slots)
}

export function watchHeroMovement(nav: HTMLElement): () => void {
  let slots: readonly HTMLElement[] = []

  const paint = () => {
    const nextSlots = [
      ...nav.querySelectorAll<HTMLElement>('[data-hero-scroll-slot]'),
    ]
    for (const slot of slots)
      if (!nextSlots.includes(slot)) disposeMaterialRoot(slot, false)

    slots = nextSlots
    const list = nav.querySelector('.hero-movement-list')
    if (list?.parentElement) paintRosterScroll(list, list.parentElement, slots)
  }

  nav.addEventListener('scroll', paint, true)
  nav.ownerDocument.addEventListener(
    'load',
    (event) => {
      if (elementOf(event.target)?.matches('link[rel=stylesheet]')) paint()
    },
    true,
  )
  const observer = new ResizeObserver(paint)
  observer.observe(nav)

  return paint
}
