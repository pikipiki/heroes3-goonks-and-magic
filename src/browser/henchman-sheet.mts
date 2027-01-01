import { getLanguage } from './locale-state.mjs'
import { createButtonSource } from './ui/material-components.mjs'
import { readMessage } from './ui/mui-runtime.mjs'

import type {
  Henchman,
  HenchmanCandidate,
  HenchmanSheetOptions,
  SheetUnit,
  SheetView,
} from './henchman-sheet.types.mjs'
import type { MessageKey } from '../i18n/messages.js'

const BANNER_STYLES: readonly MessageKey[] = [
  'henchman.styleHealth',
  'henchman.styleAttack',
  'henchman.styleDefense',
  'henchman.styleDamage',
  'henchman.styleSpeed',
  'henchman.styleExperience',
  'henchman.styleDefenseReduction',
  'henchman.stylePartialBlock',
  'henchman.styleRetaliations',
]

const HENCHMAN_ACTIONS = {
  choose: '0',
  dismiss: '1',
  resurrect: '2',
  equipBanner: '3',
  bannerStyle: '4',
  returnBanner: '5',
  giveHeldBanner: '6',
}

function companionText(messageKey: MessageKey): string {
  return readMessage(messageKey, getLanguage())
}

function textSource<Tag extends 'p' | 'h3' | 'h4' | 'span' | 'dt' | 'dd'>(
  tagName: Tag,
  text: string,
): HTMLElementTagNameMap[Tag] {
  const element = document.createElement(tagName)
  element.textContent = text

  return element
}

function companionButton(
  action: string,
  label: string,
  disabled: boolean,
): HTMLButtonElement {
  const button = createButtonSource(disabled)
  button.dataset['henchmanAction'] = action
  button.textContent = label

  return button
}

function hasBanner({ bannerStyle }: Henchman<SheetUnit>): boolean {
  return bannerStyle !== undefined && bannerStyle >= 0
}

function statsSource(unit: SheetUnit): HTMLDListElement {
  const stats = document.createElement('dl')
  stats.className = 'creature-stats'
  const entries = [
    { label: 'ATK', value: unit.attack },
    { label: 'DEF', value: unit.defense },
    { label: 'DMG', value: `${unit.damageMin}–${unit.damageMax}` },
    { label: 'HP', value: unit.health },
    { label: 'SPD', value: unit.speed },
  ]
  for (const { label, value } of entries) {
    const cell = document.createElement('div')
    cell.append(textSource('dt', label), textSource('dd', String(value)))
    stats.append(cell)
  }

  return stats
}

function companionActions<Unit extends SheetUnit>({
  state,
  isHeld,
  isWaiting,
}: SheetView<Unit>): HTMLElement {
  const actions = document.createElement('div')
  actions.className = 'henchman-actions'
  const locked = isWaiting || isHeld
  if (!state.alive) {
    const label = companionText('henchman.resurrect')
    const gold = companionText('henchman.gold')
    const total = `${label} · ${state.resurrectionCost} ${gold}`
    actions.append(
      companionButton(
        HENCHMAN_ACTIONS.resurrect,
        total,
        locked || !state.canResurrect,
      ),
    )
  }

  actions.append(
    companionButton(
      HENCHMAN_ACTIONS.dismiss,
      companionText('henchman.dismiss'),
      locked,
    ),
  )

  return actions
}

function companionNotes(state: Henchman<SheetUnit>): HTMLParagraphElement[] {
  const notes: HTMLParagraphElement[] = []
  if (state.bannerEnabled && hasBanner(state)) {
    notes.push(textSource('p', companionText('henchman.bannerLoss')))
  }

  if (!state.alive) {
    const messageKey = state.reviveAnywhere
      ? 'henchman.reviveHere'
      : 'henchman.reviveTown'
    notes.push(textSource('p', companionText(messageKey)))
  }

  return notes
}

function appendCompanion<Unit extends SheetUnit>(
  contents: HTMLElement,
  view: SheetView<Unit>,
  unit: Unit,
): void {
  const { state, portrait } = view
  const portraitNode = portrait(unit)
  if (portraitNode) {
    contents.append(portraitNode)
  }

  const level = companionText('heroSheet.level')
  const heading = `${unit.name ?? ''} · ${level} ${state.level}`
  const alive = companionText(state.alive ? 'henchman.alive' : 'henchman.dead')
  const nextLevel = companionText('henchman.nextLevel')
  const experience = `${alive} · ${state.experience} XP · ${state.nextLevel} ${nextLevel}`
  contents.append(textSource('h4', heading), textSource('p', experience))
  if (state.stackExperienceEnabled) {
    const stack = companionText('henchman.stackExperience')
    const rank = companionText('henchman.rank')
    const progress = `${stack} : ${state.stackExperience} · ${rank} ${state.rank}`
    contents.append(textSource('p', progress))
  }

  contents.append(
    statsSource(unit),
    companionActions(view),
    ...companionNotes(state),
  )
}

function equippedBannerSources<Unit extends SheetUnit>({
  state,
  isHeld,
  isWaiting,
}: SheetView<Unit>): HTMLElement[] {
  const locked = isWaiting || isHeld
  const { bannerStyle } = state
  const choices = document.createElement('div')
  choices.className = 'henchman-candidates'
  const styles = BANNER_STYLES.map((messageKey, style) => {
    const selected = bannerStyle === style
    const name = companionText(messageKey)
    const button = companionButton(
      HENCHMAN_ACTIONS.bannerStyle,
      name,
      locked || selected,
    )
    button.dataset['henchmanSlot'] = String(style)
    button.setAttribute('aria-pressed', String(selected))

    return button
  })
  choices.append(...styles)
  const equipped = BANNER_STYLES.find(
    (messageKey, style) => style === bannerStyle,
  )
  const label = companionText('henchman.bannerStyle')
  const name = equipped ? companionText(equipped) : ''
  const returnLabel = companionText('henchman.returnBanner')
  const returnButton = companionButton(
    HENCHMAN_ACTIONS.returnBanner,
    returnLabel,
    locked || !state.canReturnBanner,
  )

  return [textSource('p', `${label} : ${name}`), choices, returnButton]
}

function bannerSource<Unit extends SheetUnit>(
  view: SheetView<Unit>,
): HTMLElement {
  const { state, isHeld, isWaiting } = view
  const section = document.createElement('section')
  section.className = 'hero-secondary'
  section.append(textSource('h3', companionText('henchman.banner')))
  if (isHeld && state.canEquipHeldBanner) {
    const giveLabel = companionText('henchman.giveHeldBanner')
    section.append(
      companionButton(HENCHMAN_ACTIONS.giveHeldBanner, giveLabel, isWaiting),
    )
  }

  if (hasBanner(state)) {
    section.append(...equippedBannerSources(view))
  } else {
    const equipLabel = companionText('henchman.equipBanner')
    const locked = isWaiting || isHeld
    const equip = companionButton(
      HENCHMAN_ACTIONS.equipBanner,
      equipLabel,
      locked || !state.canEquipBanner,
    )
    section.append(
      textSource('p', companionText('henchman.bannerAvailable')),
      equip,
    )
  }

  return section
}

function candidateSource<Unit extends SheetUnit>(
  candidate: HenchmanCandidate<Unit>,
  { portrait, isHeld, isWaiting }: SheetView<Unit>,
): HTMLButtonElement {
  const locked = isWaiting || isHeld
  const button = companionButton(
    HENCHMAN_ACTIONS.choose,
    '',
    locked || !candidate.available,
  )
  button.dataset['henchmanSlot'] = String(candidate.slot)
  button.dataset['henchmanCreature'] = String(candidate.id)
  const portraitNode = portrait(candidate)
  if (portraitNode) {
    button.append(portraitNode)
  }

  button.append(textSource('span', candidate.name ?? ''))

  return button
}

function choiceSource<Unit extends SheetUnit>(
  view: SheetView<Unit>,
): HTMLElement {
  const { state } = view
  const { replacementLossPercent: loss } = state
  const section = document.createElement('section')
  section.className = 'hero-secondary'
  const messageKey =
    state.returnToArmy === false
      ? 'henchman.departure'
      : 'henchman.returnToArmy'
  const introduction = `${companionText('henchman.gainCompanion')} ${companionText(messageKey)}`
  section.append(
    textSource('h3', companionText('henchman.choose')),
    textSource('p', introduction),
  )
  if (loss !== undefined && loss > 0) {
    const note = companionText('henchman.loss').replace('{loss}', String(loss))
    section.append(textSource('p', note))
  }

  const candidates = document.createElement('div')
  candidates.className = 'henchman-candidates'
  const choices = (state.candidates ?? []).map((candidate) =>
    candidateSource(candidate, view),
  )
  candidates.append(...choices)
  section.append(candidates)

  return section
}

export function henchmanSheetSource<Unit extends SheetUnit>(
  hero: { readonly henchman?: Henchman<Unit>; readonly picked?: unknown },
  {
    portrait = () => null,
    canAct = false,
    pending = false,
  }: HenchmanSheetOptions<Unit> = {},
): HTMLElement | null {
  const { henchman: state } = hero
  if (!state) {
    return null
  }

  const { unit } = state
  const view = {
    state,
    portrait,
    isHeld: Boolean(hero.picked),
    isWaiting: !canAct || pending,
  }
  const sheet = document.createElement('div')
  sheet.className = 'henchman-sheet'
  const specialty = document.createElement('section')
  specialty.className = 'hero-specialty'
  const contents = document.createElement('div')
  contents.append(
    textSource('h3', companionText('henchman.companion')),
    textSource('p', companionText('henchman.help')),
  )
  if (unit) {
    appendCompanion(contents, view, unit)
  } else {
    contents.append(textSource('p', companionText('henchman.empty')))
  }

  specialty.append(contents)
  sheet.append(specialty)
  if (unit && state.bannerEnabled) {
    sheet.append(bannerSource(view))
  }

  sheet.append(choiceSource(view))

  return sheet
}
