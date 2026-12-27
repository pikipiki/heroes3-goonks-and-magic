import { artifactSetSources } from './advanced-classes-details.mjs'
import {
  artifactSource,
  backpackSources,
  moveSource,
  wornSource,
} from './hero-artifact-markup.mjs'
import {
  heroArmyOf,
  heroOf,
  isOwned,
  listedArtifacts,
} from './hero-sheet-data.mjs'
import { heroIconSource, heroSkillsSource } from './hero-skills-markup.mjs'
import { henchmanSheetSource } from './henchman-sheet.mjs'
import { getLanguage } from './locale-state.mjs'
import { required } from './required-value.mjs'
import {
  createButtonSource,
  createTonalButtonSource,
} from './ui/material-components.mjs'
import { readMessage } from './ui/mui-runtime.mjs'
import { warMachineSources } from './war-machine-stats.mjs'

import type { MessageKey } from '../i18n/messages.js'
import type { HeroPortrait } from './hero-sheet-markup.mjs'
import type { HeroSession, HeroSheet } from './hero-sheet-data.mjs'

const HERO_FACE_WIDTH = 58
const HERO_FACE_HEIGHT = 64
const PRIMARY_STAT_KEYS: ReadonlyArray<readonly [MessageKey, MessageKey]> = [
  ['heroSheet.primaryAttack', 'heroSheet.primaryAttackShort'],
  ['heroSheet.primaryDefense', 'heroSheet.primaryDefenseShort'],
  ['heroSheet.primaryPower', 'heroSheet.primaryPowerShort'],
  ['heroSheet.primaryKnowledge', 'heroSheet.primaryKnowledgeShort'],
]

function labelFor(messageKey: MessageKey): string {
  return readMessage(messageKey, getLanguage())
}

export function heroPrimaryStatsSource({
  primaryIcons,
  primarySkills,
}: HeroSheet): HTMLDListElement {
  const stats = document.createElement('dl')
  stats.className = 'hero-primary'
  stats.setAttribute('translate', 'no')
  stats.setAttribute('aria-label', labelFor('heroSheet.primaryStats'))
  const rows = PRIMARY_STAT_KEYS.map(([normal, short], index) => {
    const cell = document.createElement('div')
    const label = document.createElement('dt')
    const full = document.createElement('span')
    const name = labelFor(normal)
    full.className = 'hero-stat-label-full'
    full.textContent = name
    const abbreviation = document.createElement('abbr')
    abbreviation.className = 'hero-stat-label-short'
    abbreviation.title = name
    abbreviation.textContent = labelFor(short)
    label.append(full, abbreviation)
    const value = document.createElement('dd')
    const icon = heroIconSource(primaryIcons?.[index])
    if (icon) {
      value.append(icon)
    }

    value.append(String(primarySkills?.[index] ?? 0))
    cell.append(label, value)

    return cell
  })
  stats.append(...rows)

  return stats
}

export function heroHeaderSource(hero: HeroSheet): HTMLElement {
  const header = document.createElement('header')
  header.className = 'hero-card-head'
  const face = document.createElement('canvas')
  face.className = 'hero-face'
  face.width = HERO_FACE_WIDTH
  face.height = HERO_FACE_HEIGHT
  face.setAttribute('aria-hidden', 'true')
  const description = document.createElement('div')
  const heading = document.createElement('h2')
  heading.textContent = hero.name ?? ''
  const level = document.createElement('p')
  level.textContent = `${labelFor('heroSheet.level')} ${hero.level ?? 1} ${hero.className ?? ''}`
  const vitals = document.createElement('div')
  vitals.className = 'hero-vitals'
  description.append(heading, level, vitals)
  const close = createButtonSource(false)
  close.setAttribute('data-hero-close', '')
  const closeLabel = isOwned(hero) ? 'heroSheet.backToMap' : 'heroSheet.back'
  close.setAttribute('aria-label', labelFor(closeLabel))
  close.textContent = '✕'
  header.append(face, description, close)

  return header
}

function tabButton(
  name: string,
  label: string,
  selected: string,
  disabled = false,
): HTMLButtonElement {
  const button = createButtonSource(disabled)
  button.dataset['heroTab'] = name
  button.setAttribute('aria-pressed', String(selected === name))
  button.textContent = label

  return button
}

function setsButton(selected: string, locked: boolean): HTMLButtonElement {
  const button = createTonalButtonSource(
    labelFor('heroSheet.artifactSets'),
    locked,
  )
  button.dataset['heroTab'] = 'sets'
  button.setAttribute('aria-pressed', String(selected === 'sets'))

  return button
}

function rebalanceButton(disabled: boolean): HTMLButtonElement {
  const button = createButtonSource(disabled)
  button.type = 'button'
  button.setAttribute('data-hero-source-rebalance', '')
  button.title = labelFor('heroSheet.rebalanceTitle')
  button.textContent = labelFor('heroSheet.rebalance')

  return button
}

function classicButton(): HTMLButtonElement {
  const button = createButtonSource(false)
  button.setAttribute('data-hero-classic', '')
  button.textContent = labelFor('heroSheet.classic')

  return button
}

function commanderButton(locked: boolean): HTMLButtonElement {
  const button = createButtonSource(locked)
  button.setAttribute('data-hero-commander', '')
  button.setAttribute('aria-label', labelFor('heroSheet.openCommander'))
  const canvasHost = document.createElement('span')
  canvasHost.className = 'hero-commander-art'
  canvasHost.setAttribute('aria-hidden', 'true')
  const caption = document.createElement('span')
  caption.textContent = labelFor('heroSheet.commander')
  button.append(canvasHost, caption)

  return button
}

export function heroTabsSource(
  session: HeroSession,
  hero: HeroSheet,
): HTMLElement {
  const { tab: activeTab } = session
  const { henchman, picked } = hero
  const locked = Boolean(picked)
  const owned = isOwned(hero)
  const navigation = document.createElement('nav')
  navigation.className = 'hero-bag-tabs'
  navigation.setAttribute('aria-label', labelFor('heroSheet.sheet'))
  const troops = heroArmyOf(session)?.slots ?? []
  const armyCount = troops.filter((unit) => (unit?.count ?? 0) > 0).length
  const carried = hero.backpack?.filter(({ name }) => name).length ?? 0
  const army = `${labelFor('heroSheet.army')} · ${armyCount}`
  const backpack = `${labelFor('heroSheet.backpack')} · ${carried}`
  navigation.append(
    tabButton('army', army, activeTab, locked),
    tabButton('worn', labelFor('heroSheet.equipment'), activeTab),
  )
  if (hero.artifactSets?.length) {
    navigation.append(setsButton(activeTab, locked))
  }

  if (hero.canRebalanceSourceArtifacts) {
    const canAct = Boolean(session.state.turn) && owned
    navigation.append(rebalanceButton(locked || !canAct))
  }

  navigation.append(
    tabButton('backpack', backpack, activeTab),
    tabButton('skills', labelFor('heroSheet.skills'), activeTab, locked),
  )
  if (hero.warMachines) {
    navigation.append(
      tabButton(
        'war-machines',
        labelFor('heroSheet.warMachines'),
        activeTab,
        locked,
      ),
    )
  }

  if (henchman) {
    const disabled = locked && !henchman.canEquipHeldBanner
    navigation.append(
      tabButton(
        'henchman',
        labelFor('heroSheet.companion'),
        activeTab,
        disabled,
      ),
    )
  }

  if (owned) {
    navigation.append(classicButton())
  }

  if (Number.isInteger(hero.commanderIcon)) {
    navigation.append(commanderButton(locked))
  }

  return navigation
}

function artifactDock(session: HeroSession, hero: HeroSheet): HTMLElement {
  if (hero.picked && isOwned(hero)) {
    return moveSource(session, hero.picked.name)
  }

  const artifact = listedArtifacts(session).find(
    ({ slot }) => slot === session.selected,
  )

  return artifactSource(session, artifact)
}

function inventoryLabel(session: HeroSession): string {
  if (session.tab === 'army') {
    return labelFor('heroSheet.gridArmy')
  }

  if (session.tab === 'skills') {
    return labelFor('heroSheet.gridSkills')
  }

  if (session.tab === 'sets') {
    return labelFor('heroSheet.artifactSets')
  }

  if (session.tab === 'war-machines') {
    return labelFor('heroSheet.warMachines')
  }

  return labelFor(
    session.tab === 'backpack'
      ? 'heroSheet.gridBackpack'
      : 'heroSheet.gridWorn',
  )
}

export function heroNativeSheetSource(
  session: HeroSession,
  portrait: HeroPortrait,
  hasCampaignEffects: boolean,
): HTMLElement[] {
  const hero = heroOf(session)
  const grid = document.createElement('section')
  grid.className = 'hero-equipment-grid'
  grid.setAttribute('aria-label', inventoryLabel(session))
  const heading = heroHeaderSource(hero)
  const statistics = heroPrimaryStatsSource(hero)
  const tabs = heroTabsSource(session, hero)
  const sections = [heading, statistics, tabs, grid]
  if (session.tab === 'army') {
    return sections
  }

  if (session.tab === 'henchman') {
    const canAct = Boolean(session.state.turn) && isOwned(hero)
    const sheet = henchmanSheetSource(hero, {
      portrait,
      canAct,
      pending: Boolean(session.henchmanPending),
    })
    if (sheet) {
      grid.append(sheet)
    }

    return sections
  }

  if (session.tab === 'skills') {
    grid.append(
      ...heroSkillsSource(hero, session.state.turn, hasCampaignEffects),
    )

    return sections
  }

  if (session.tab === 'war-machines') {
    const machines = required(hero.warMachines, 'war machine tab')
    const canChange = Boolean(session.state.turn) && isOwned(hero)
    const unlocked = canChange && !hero.picked
    const content = warMachineSources(machines, {
      canChange: unlocked,
      equipped: hero.slots ?? [],
    })
    grid.append(...content)

    return sections
  }

  if (session.tab === 'sets') {
    const sets = required(hero.artifactSets, 'artifact sets tab')
    grid.append(artifactSetSources(sets, getLanguage() === 'fr'))

    return sections
  }

  if (session.tab === 'backpack') {
    grid.append(...backpackSources(session))
  } else {
    grid.append(wornSource(session))
  }

  sections.push(artifactDock(session, hero))

  return sections
}
