import { compactCreatureStatsSource } from './ui/data-display.mjs'
import { readMessage } from './ui/mui-runtime.mjs'
import { createButtonSource } from './ui/render.mjs'

import type {
  ArmySlotSourceOptions,
  ArmySlotSourceUnit,
} from './hero-army-slot-source.types.mjs'

function slotCaption(className: string, text: string): HTMLSpanElement {
  const caption = document.createElement('span')
  caption.className = className
  caption.textContent = text

  return caption
}

function emptySlotContent(french: boolean): HTMLDivElement {
  const content = document.createElement('div')
  content.className = 'hero-army-empty-content'
  const placeholder = slotCaption('hero-empty', '＋')
  placeholder.setAttribute('aria-hidden', 'true')
  const label = readMessage('heroArmy.slot.empty', french ? 'fr' : 'en')
  content.append(placeholder, slotCaption('hero-army-empty-label', label))

  return content
}

function slotArtwork<Unit extends ArmySlotSourceUnit>(
  unit: Unit,
  portrait: ArmySlotSourceOptions<Unit>['portrait'],
): HTMLDivElement {
  const artwork = document.createElement('div')
  artwork.className = 'hero-army-slot-art'
  const picture = portrait(unit)
  if (picture) {
    artwork.append(picture)
  }

  const count = document.createElement('strong')
  count.className = 'hero-army-slot-count'
  count.textContent = `× ${unit.count}`
  artwork.append(count)

  return artwork
}

function filledSlotContent<Unit extends ArmySlotSourceUnit>(
  unit: Unit,
  options: ArmySlotSourceOptions<Unit>,
): HTMLDivElement {
  const content = document.createElement('div')
  content.className = 'hero-army-slot-content'
  const detail = document.createElement('div')
  detail.className = 'hero-army-slot-info'
  const title = document.createElement('div')
  title.className = 'hero-army-slot-title'
  title.append(slotCaption('hero-army-slot-name', unit.name))
  if (unit.shooter) {
    const badge = slotCaption('hero-army-shooter-badge', '🏹')
    badge.title = readMessage(
      'heroArmy.slot.ranged',
      options.french ? 'fr' : 'en',
    )
    title.append(badge)
  }

  detail.append(title, compactCreatureStatsSource(unit))
  content.append(slotArtwork(unit, options.portrait), detail)

  return content
}

export function armySlotSource<Unit extends ArmySlotSourceUnit>(
  slot: number,
  unit: Unit | null,
  options: ArmySlotSourceOptions<Unit>,
): HTMLButtonElement {
  const button = createButtonSource(options.disabled)
  const pressed = unit !== null && options.selected
  const classes = ['hero-army-slot']
  if (unit === null) {
    classes.push('hero-army-empty')
  }

  if (pressed) {
    classes.push('selected')
  }

  if (options.target) {
    classes.push('can-target')
  }

  classes.push(options.extraClass)
  button.type = 'button'
  button.className = classes.join(' ')
  button.dataset['exchangeSlot'] = options.slotMarker
  button.setAttribute('aria-pressed', String(pressed))
  button.setAttribute('aria-label', options.ariaLabel)
  const position = slotCaption('hero-army-slot-num', `#${slot + 1}`)
  const contents = unit
    ? filledSlotContent(unit, options)
    : emptySlotContent(options.french)
  button.append(position, contents)

  return button
}
