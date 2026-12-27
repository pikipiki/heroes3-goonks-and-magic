import { artifactSetsMarkup } from './advanced-classes-details.mjs'
import { getLanguage } from './locale-state.mjs'
import { renderHenchmanSheet } from './henchman-sheet.mjs'
import {
  artifactMarkup,
  backpackMarkup,
  moveMarkup,
  wornMarkup,
} from './hero-artifact-markup.mjs'
import {
  heroOf,
  isFrench,
  isOwned,
  listedArtifacts,
  heroArmyOf,
  translated,
} from './hero-sheet-data.mjs'
import { heroIcon, skillsMarkup } from './hero-skills-markup.mjs'
import { buttonMarkup, escapeUI } from './ui/material-components.mjs'
import { readMessage } from './ui/mui-runtime.mjs'
import { warMachinesMarkup } from './war-machine-stats.mjs'

import type {
  HeroSheetVitalView,
  HeroSheetVitalsProps,
} from '../components/hero/HeroSheetVitals/HeroSheetVitals.types.js'
import type { HenchmanUnit } from './henchman-sheet.mjs'
import type { HeroSession, HeroSheet, TroopUnit } from './hero-sheet-data.mjs'

export type HeroPortrait = (unit: TroopUnit | HenchmanUnit) => string

const setsLabel = () => translated('Artifact sets', 'Ensembles d’artefacts')

const machinesLabel = () => translated('War machines', 'Machines de guerre')

function vitalView(
  text: string,
  iconIndex: number | undefined,
): HeroSheetVitalView {
  if (typeof iconIndex !== 'number' || !Number.isInteger(iconIndex)) {
    return { text }
  }

  return { text, iconIndex }
}

export function heroVitalsView(hero: HeroSheet): HeroSheetVitalsProps {
  const language = getLanguage()
  const manaUnit = readMessage('heroSheet.manaUnit', language)
  const { experience, experienceIcon, mana, manaIcon, manaLimit } = hero
  const manaText = `${mana ?? 0} / ${manaLimit ?? 0} ${manaUnit}`
  const manaView = vitalView(manaText, manaIcon)
  if (experience === undefined) {
    return { mana: manaView }
  }

  const experienceUnit = readMessage('heroSheet.experienceUnit', language)
  const experienceText = `${experience.toLocaleString()} ${experienceUnit}`
  const experienceView = vitalView(experienceText, experienceIcon)

  return { mana: manaView, experience: experienceView }
}

function primaryMarkup({ primaryIcons, primarySkills }: HeroSheet) {
  const [names, shortNames] = isFrench()
    ? [
        ['Attaque', 'Défense', 'Puissance', 'Connaissance'],
        ['ATQ', 'DÉF', 'PUI', 'CON'],
      ]
    : [
        ['Attack', 'Defense', 'Power', 'Knowledge'],
        ['ATK', 'DEF', 'PWR', 'KNW'],
      ]
  const stats = names.map(
    (name, index) =>
      `<div><dt><span class="hero-stat-label-full">${name}</span><abbr class="hero-stat-label-short" title="${name}">${shortNames[index]}</abbr></dt><dd>${heroIcon(primaryIcons?.[index])}${primarySkills?.[index] ?? 0}</dd></div>`,
  )

  return `<dl class="hero-primary" translate="no" aria-label="${translated('Primary stats', 'Statistiques principales')}">${stats.join('')}</dl>`
}

function optionalTabs({ state, tab }: HeroSession, hero: HeroSheet) {
  const { henchman, picked } = hero
  const locked = picked ? 'disabled' : ''
  const sets = hero.artifactSets?.length
    ? buttonMarkup({
        label: setsLabel(),
        attributes: `data-hero-tab="sets" aria-pressed="${tab === 'sets'}"`,
        disabled: !!picked,
      })
    : ''
  const rebalance = hero.canRebalanceSourceArtifacts
    ? `<button type="button" data-hero-source-rebalance ${picked || !state.turn || !isOwned(hero) ? 'disabled' : ''} title="${translated('Refresh equipped artifacts that balance primary stats', 'Actualiser les bonus des objets qui équilibrent les caractéristiques')}">${translated('Rebalance', 'Rééquilibrer')}</button>`
    : ''
  const machines = hero.warMachines
    ? `<button data-hero-tab="war-machines" aria-pressed="${tab === 'war-machines'}" ${locked}>${machinesLabel()}</button>`
    : ''
  const companion = henchman
    ? `<button data-hero-tab="henchman" aria-pressed="${tab === 'henchman'}" ${picked && !henchman.canEquipHeldBanner ? 'disabled' : ''}>${translated('Henchman', 'Compagnon')}</button>`
    : ''
  const commander = Number.isInteger(hero.commanderIcon)
    ? `<button data-hero-commander aria-label="${translated('Open commander', 'Ouvrir le commandant')}" ${locked}><span class="hero-commander-art" aria-hidden="true"></span><span>${translated('Commander', 'Commandant')}</span></button>`
    : ''

  return { sets, rebalance, machines, companion, commander, locked }
}

function tabsMarkup(session: HeroSession, hero: HeroSheet) {
  const { tab } = session
  const troops = heroArmyOf(session)?.slots || []
  const armyCount = troops.filter((unit) => unit && unit.count > 0).length
  const carried = hero.backpack?.filter(({ name }) => name).length || 0
  const optional = optionalTabs(session, hero)
  const { commander, companion, locked, machines, rebalance, sets } = optional

  return `<nav class="hero-bag-tabs" aria-label="Hero sheet">
   <button data-hero-tab="army" aria-pressed="${tab === 'army'}" ${locked}>${translated('Army', 'Armée')} · ${armyCount}</button>
   <button data-hero-tab="worn" aria-pressed="${tab === 'worn'}">${translated('Equipment', 'Équipement')}</button>
   ${sets}
   ${rebalance}
   <button data-hero-tab="backpack" aria-pressed="${tab === 'backpack'}">${translated('Backpack', 'Sac')} · ${carried}</button>
   <button data-hero-tab="skills" aria-pressed="${tab === 'skills'}" ${locked}>${translated('Skills', 'Compétences')}</button>
   ${machines}
   ${companion}
   ${isOwned(hero) ? '<button data-hero-classic>Classic</button>' : ''}
   ${commander}
  </nav>`
}

function contentMarkup(session: HeroSession, portrait: HeroPortrait) {
  const hero = heroOf(session)
  const { henchmanPending, state, tab } = session
  const canAct = !!state.turn && isOwned(hero)
  if (tab === 'sets' && hero.artifactSets)
    return artifactSetsMarkup(hero.artifactSets, isFrench())

  if (tab === 'war-machines' && hero.warMachines)
    return warMachinesMarkup(hero.warMachines, {
      canChange: canAct && !hero.picked,
      equipped: hero.slots ?? [],
    })

  if (tab === 'henchman')
    return renderHenchmanSheet(hero, {
      portrait,
      canAct,
      pending: !!henchmanPending,
    })

  if (tab === 'army') return ''

  if (tab === 'skills') return skillsMarkup(hero, state.turn)

  return tab === 'backpack' ? backpackMarkup(session) : wornMarkup(session)
}

function dockMarkup(session: HeroSession) {
  const hero = heroOf(session)
  if (
    ['army', 'skills', 'henchman', 'war-machines', 'sets'].includes(session.tab)
  )
    return ''

  if (hero.picked && isOwned(hero)) return moveMarkup(session, hero.picked.name)

  const item = listedArtifacts(session).find(
    ({ slot }) => slot === session.selected,
  )

  return artifactMarkup(session, item)
}

const gridLabels: Readonly<Record<string, () => string>> = {
  sets: setsLabel,
  'war-machines': machinesLabel,
  army: () => 'Army',
  skills: () => 'Skills',
  backpack: () => 'Backpack artefacts',
}

export function heroSheetMarkup(
  session: HeroSession,
  portrait: HeroPortrait,
): string {
  const hero = heroOf(session)
  const label = gridLabels[session.tab]?.() ?? 'Worn artefacts'

  return `<header class="hero-card-head">
   <canvas class="hero-face" width="58" height="64" aria-hidden="true"></canvas>
   <div><h2>${escapeUI(hero.name)}</h2><p>${translated('Level', 'Niveau')} ${hero.level ?? 1} ${escapeUI(hero.className)}</p>
    <div class="hero-vitals"></div></div>
   <button data-hero-close aria-label="${isOwned(hero) ? 'Back to map' : 'Back'}">✕</button>
  </header>
  ${primaryMarkup(hero)}
  ${tabsMarkup(session, hero)}
  <section class="hero-equipment-grid" aria-label="${label}">${contentMarkup(session, portrait)}</section>
  ${dockMarkup(session)}`
}
