import { createTonalButtonSource } from './ui/material-components.mjs'
import { readMessage } from './ui/mui-runtime.mjs'
import { getLanguage } from './locale-state.mjs'

import type { HeroCampaignEffectsProps } from '../components/hero/HeroCampaignEffects/HeroCampaignEffects.types.js'
import type { MessageKey } from '../i18n/messages.js'
import type {
  CampaignEffect,
  HeroSheet,
  HeroSkill,
  HeroSpecialty,
  SourceProgression,
} from './hero-sheet-data.mjs'

const goldEffect = 4
const movementEffect = 65

const HERO_ICON_EDGE = 48

export function heroIconSource(
  index: number | undefined,
): HTMLCanvasElement | null {
  if (!Number.isInteger(index)) {
    return null
  }

  const icon = document.createElement('canvas')
  icon.className = 'hero-icon'
  icon.width = HERO_ICON_EDGE
  icon.height = HERO_ICON_EDGE
  icon.dataset['heroIcon'] = String(index)
  icon.setAttribute('aria-hidden', 'true')

  return icon
}

function skillText(messageKey: MessageKey): string {
  return readMessage(messageKey, getLanguage())
}

function description(text: string | undefined): string {
  return text?.replace(/[{}]/g, '') ?? ''
}

function progressionSource({
  attackDefense,
  damage,
  family,
  healthPercent,
  warMachines,
}: SourceProgression): HTMLParagraphElement {
  const line = document.createElement('p')
  line.className = 'hero-source-specialty'
  const context = skillText('heroSkill.specialtyContext')
  const target = warMachines
    ? skillText('heroSkill.warMachines')
    : (family ?? '')
  const defense = skillText(
    warMachines ? 'heroSkill.warMachineDefense' : 'heroSkill.defense',
  )
  const damages = skillText(
    warMachines ? 'heroSkill.warMachineDamage' : 'heroSkill.damage',
  )
  const health = skillText('heroSkill.health')
  line.textContent = `${context} · ${target} : +${attackDefense} ${defense} · +${damage} ${damages} · +${healthPercent}% ${health}`

  return line
}

function specialtySource(
  specialty: HeroSpecialty | null | undefined,
): HTMLElement | null {
  if (!specialty?.name) {
    return null
  }

  const section = document.createElement('section')
  section.className = 'hero-specialty'
  const icon = heroIconSource(specialty.icon)
  if (icon) {
    section.append(icon)
  }

  const contents = document.createElement('div')
  const heading = document.createElement('h3')
  heading.textContent = skillText('heroSkill.specialty')
  const name = document.createElement('strong')
  name.textContent = specialty.name
  const text = document.createElement('p')
  text.textContent = description(specialty.description)
  contents.append(heading, name, text)
  if (specialty.sourceProgression) {
    contents.append(progressionSource(specialty.sourceProgression))
  }

  section.append(contents)

  return section
}

function isCampaignEffect({
  delta,
  kind,
  remainingDays,
}: CampaignEffect): boolean {
  const supported = kind === goldEffect || kind === movementEffect
  const hasDuration = Number.isInteger(delta) && Number.isInteger(remainingDays)

  return supported && hasDuration
}

function signedAmount(delta: number): string {
  const amount = Math.abs(delta)
  if (delta > 0) {
    return `+${amount}`
  }

  return delta < 0 ? `−${amount}` : `${amount}`
}

function durationText({ permanent, remainingDays }: CampaignEffect): string {
  if (permanent) {
    return skillText('heroSkill.permanent')
  }

  if (remainingDays === 0) {
    return skillText('heroSkill.lastDay')
  }

  const unit = skillText(
    remainingDays === 1 ? 'heroSkill.remainingDay' : 'heroSkill.remainingDays',
  )

  return `${remainingDays} ${unit}`
}

function specialtySection(title: string, detail: HTMLElement): HTMLElement {
  const section = document.createElement('section')
  section.className = 'hero-specialty'
  const contents = document.createElement('div')
  const heading = document.createElement('h3')
  heading.textContent = title
  contents.append(heading, detail)
  section.append(contents)

  return section
}

function campaignEffectLabel(
  effect: CampaignEffect,
  index: number,
): HeroCampaignEffectsProps['effects'][number] {
  const resource = skillText(
    effect.kind === goldEffect ? 'heroSkill.gold' : 'heroSkill.movement',
  )
  const amount = signedAmount(effect.delta)
  const perDay = skillText('heroSkill.perDay')
  const duration = durationText(effect)
  const label = `${resource} : ${amount} ${perDay} · ${duration}`
  const effectKey = String(index)

  return { key: effectKey, label }
}

export function heroCampaignEffectsView({
  campaignEffects,
}: HeroSheet): HeroCampaignEffectsProps | null {
  const effects: readonly CampaignEffect[] = Array.isArray(campaignEffects)
    ? campaignEffects.filter(isCampaignEffect)
    : []
  if (effects.length === 0) {
    return null
  }

  const title = skillText('heroSkill.campaign')
  const entries = effects.map(campaignEffectLabel)

  return { title, effects: entries }
}

function campaignHost(): HTMLElement {
  const section = document.createElement('section')
  section.className = 'hero-specialty'
  section.toggleAttribute('data-hero-campaign-effects', true)

  return section
}

function combatSource({ luck, morale }: HeroSheet): HTMLDListElement {
  const grid = document.createElement('dl')
  grid.className = 'hero-combat-stats'
  const stats = { Morale: morale, Luck: luck }
  for (const [name, stat] of Object.entries(stats)) {
    if (!stat) {
      continue
    }

    const entry = document.createElement('div')
    const label = document.createElement('dt')
    label.textContent = name
    const amount = document.createElement('dd')
    const icon = heroIconSource(stat.icon)
    if (icon) {
      amount.append(icon)
    }

    amount.append(String(stat.value))
    entry.append(label, amount)
    grid.append(entry)
  }

  return grid
}

function skillSource(
  skill: HeroSkill,
  turn: boolean | undefined,
): HTMLLIElement {
  const entry = document.createElement('li')
  const icon = heroIconSource(skill.icon)
  if (icon) {
    entry.append(icon)
  }

  const contents = document.createElement('div')
  const title = document.createElement('h4')
  const mastery = document.createElement('span')
  mastery.textContent = skill.mastery ?? ''
  title.append(`${skill.name ?? ''} `, mastery)
  const detail = document.createElement('p')
  detail.textContent = description(skill.description)
  contents.append(title, detail)
  if (skill.espionage) {
    const orders = createTonalButtonSource(
      skillText('heroSkill.espionage'),
      !turn,
    )
    orders.setAttribute('data-hero-espionage', '')
    contents.append(orders)
  }

  entry.append(contents)

  return entry
}

function secondarySource(
  hero: HeroSheet,
  turn: boolean | undefined,
): HTMLElement {
  const section = document.createElement('section')
  section.className = 'hero-secondary'
  const title = document.createElement('h3')
  title.textContent = skillText('heroSkill.secondary')
  section.append(title)
  if (hero.skills?.length) {
    const list = document.createElement('ul')
    const skills = hero.skills.map((skill) => skillSource(skill, turn))
    list.append(...skills)
    section.append(list)
  } else {
    const empty = document.createElement('p')
    empty.textContent = skillText('heroSkill.empty')
    section.append(empty)
  }

  return section
}

export function heroSkillsSource(
  hero: HeroSheet,
  turn: boolean | undefined,
  hasCampaignEffects: boolean,
): HTMLElement[] {
  const sections: HTMLElement[] = []
  const specialty = specialtySource(hero.specialty)
  if (specialty) {
    sections.push(specialty)
  }

  if (hasCampaignEffects) {
    sections.push(campaignHost())
  }

  if (hero.caveEffects) {
    const cave = document.createElement('p')
    cave.textContent = description(hero.caveEffects)
    sections.push(specialtySection(skillText('heroSkill.cave'), cave))
  }

  const combat = combatSource(hero)
  if (combat.children.length) {
    sections.push(combat)
  }

  sections.push(secondarySource(hero, turn))

  return sections
}
