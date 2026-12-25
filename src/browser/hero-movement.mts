import { elementOf } from './press-target.mjs'
import { renderMarkup } from './ui/material-components.mjs'
import { disposeMaterialRoot } from './ui/mui-runtime.mjs'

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

const entities = new Map([
  ['&', '&amp;'],
  ['<', '&lt;'],
  ['>', '&gt;'],
  ['"', '&quot;'],
  ["'", '&#39;'],
])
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

const escapeText = (value: unknown) =>
  String(value ?? '').replace(/[&<>"']/g, (character) =>
    String(entities.get(character)),
  )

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

function heroMagicStatus(hero: MovingHero, language: string) {
  const mana = heroManaText(hero.mana, hero.manaLimit, language)
  const noBook = hero.hasSpellbook === false
  if (!mana && !noBook) return ''

  const missing = language === 'fr' ? 'Sans grimoire' : 'No spellbook'

  return `<span class="hero-magic-status">${mana ? `<span class="hero-mana">${mana}</span>` : ''}${noBook ? `<span class="hero-no-spellbook">${missing}</span>` : ''}</span>`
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

export function heroMovementSummary(
  state: HeroRosterState,
  language = 'en',
): string {
  const heroes = rosterOf(state)
  if (!heroes.length) return ''

  const text = language === 'fr' ? french : english
  const selected = heroes.findIndex((hero) => isSelected(hero, state))
  const solo = heroes.length <= 1
  const disabled = !state.turn || solo ? 'disabled' : ''
  const rows = heroes.map((hero, position) => {
    const row = Number.isInteger(hero.index) ? hero.index : position
    const active = position === selected
    const points = isFiniteNumber(hero.movement)
      ? wholePoints(hero.movement)
      : null
    const shown = points === null ? '—' : points.toLocaleString(text.locale)

    return `<li data-hero-row="${row}" data-movement-band="${movementBand(hero)}" class="hero-movement-item${active ? ' is-active' : ''}${points === 0 ? ' is-exhausted' : ''}"><button data-hero-index="${row}" aria-pressed="${active}" ${disabled}><strong translate="no">${escapeText(hero.name)}</strong><span>${shown} ${text.unit}</span>${heroMagicStatus(hero, language)}</button></li>`
  })

  return `<section class="hero-movement-summary" data-ui="hero-movement" data-hero-solo="${solo}" aria-label="${text.label}"><span class="hero-movement-summary__scroll-slot" data-hero-scroll-slot="-1" data-hero-scroll-label="${text.previous}"></span><ul class="hero-movement-list">${rows.join('')}</ul><span class="hero-movement-summary__scroll-slot" data-hero-scroll-slot="1" data-hero-scroll-label="${text.next}"></span></section>`
}

function removeArrow(list: Element, slot: HTMLElement) {
  const focused = slot.contains(slot.ownerDocument.activeElement)
  disposeMaterialRoot(slot, false)
  if (focused)
    list
      .querySelector<HTMLElement>('[aria-pressed=true]:not(:disabled)')
      ?.focus({ preventScroll: true })
}

function mountArrow(slot: HTMLElement, previous: boolean, disabled: boolean) {
  const direction = slot.dataset['heroScrollSlot']
  const label = escapeText(slot.dataset['heroScrollLabel'])
  renderMarkup(
    slot,
    `<button class="hero-scroll" data-hero-scroll="${direction}" aria-label="${label}" ${disabled ? 'disabled' : ''}>${previous ? '‹' : '›'}</button>`,
  )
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
