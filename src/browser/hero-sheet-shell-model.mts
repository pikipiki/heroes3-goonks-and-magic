import { heroOf } from './hero-sheet-data.mjs'
import {
  activeHeroSheetTab,
  describeHeroSheetChoices,
} from './hero-sheet-shell-navigation.mjs'
import { readMessage } from './ui/mui-runtime.mjs'
import type {
  HeroSheetCommander,
  HeroSheetPrimaryStat,
  HeroSheetShellState,
  HeroSheetTab,
  HeroSheetVital,
} from '../components/hero/HeroSheetShell/HeroSheetShell.types'
import type { MessageKey } from '../i18n/messages.js'
import type { HeroSession, HeroSheet } from './hero-sheet-data.mjs'
import type {
  HeroSheetShellProjectionOptions,
  HeroSheetStatDefinition,
} from './hero-sheet-shell-model.types.mjs'
import type { Language } from './locale-state.mjs'

const COMMANDER_FALLBACK = './web/h3-theme/commander/defense.svg'
const PRIMARY_STATS: readonly HeroSheetStatDefinition[] = [
  {
    key: 'attack',
    label: 'heroSheet.attack',
    abbreviation: 'heroSheet.attackShort',
  },
  {
    key: 'defense',
    label: 'heroSheet.defense',
    abbreviation: 'heroSheet.defenseShort',
  },
  {
    key: 'power',
    label: 'heroSheet.power',
    abbreviation: 'heroSheet.powerShort',
  },
  {
    key: 'knowledge',
    label: 'heroSheet.knowledge',
    abbreviation: 'heroSheet.knowledgeShort',
  },
]
const CONTENT_LABELS: Readonly<Record<HeroSheetTab, MessageKey>> = {
  army: 'heroSheet.army',
  worn: 'heroSheet.wornRegion',
  backpack: 'heroSheet.backpackRegion',
  skills: 'heroSheet.skills',
  sets: 'heroSheet.sets',
  'war-machines': 'heroSheet.warMachines',
  henchman: 'heroSheet.wornRegion',
}

function atlasIndex(value: number | undefined): number | undefined {
  return Number.isInteger(value) ? value : undefined
}

function heroSubtitle(hero: HeroSheet, language: Language): string {
  const level = hero.level ?? 1
  const levelLabel = readMessage('heroSheet.level', language)
  const rank = `${levelLabel} ${level}`
  const className = hero.className

  return className ? `${rank} ${className}` : rank
}

function heroMana(hero: HeroSheet, language: Language): HeroSheetVital {
  const mana = hero.mana ?? 0
  const limit = hero.manaLimit ?? 0
  const suffix = readMessage('heroSheet.mana', language)
  const label = `${mana} / ${limit} ${suffix}`
  const icon = atlasIndex(hero.manaIcon)

  return { label, icon }
}

function heroExperience(
  hero: HeroSheet,
  language: Language,
): HeroSheetVital | null {
  if (hero.experience === undefined) {
    return null
  }

  const formatted = hero.experience.toLocaleString()
  const suffix = readMessage('heroSheet.experience', language)
  const label = `${formatted} ${suffix}`
  const icon = atlasIndex(hero.experienceIcon)

  return { label, icon }
}

function describePrimaryStats(
  hero: HeroSheet,
  language: Language,
): readonly HeroSheetPrimaryStat[] {
  return PRIMARY_STATS.map((definition, index) => {
    const statKey = definition.key
    const label = readMessage(definition.label, language)
    const abbreviation = readMessage(definition.abbreviation, language)
    const value = hero.primarySkills?.[index] ?? 0
    const icon = atlasIndex(hero.primaryIcons?.[index])

    return { key: statKey, label, abbreviation, value, icon }
  })
}

function commanderArtwork(
  icon: number,
  atlasReady: boolean,
): HeroSheetCommander['artwork'] {
  if (atlasReady) {
    return { kind: 'atlas', icon }
  }

  return { kind: 'fallback', source: COMMANDER_FALLBACK }
}

function describeCommander(
  hero: HeroSheet,
  { language, atlasReady }: HeroSheetShellProjectionOptions,
): HeroSheetCommander | null {
  const icon = atlasIndex(hero.commanderIcon)
  if (icon === undefined) {
    return null
  }

  const label = readMessage('heroSheet.commander', language)
  const accessibleLabel = readMessage('heroSheet.openCommander', language)
  const disabled = Boolean(hero.picked)
  const artwork = commanderArtwork(icon, atlasReady)

  return { label, accessibleLabel, disabled, artwork }
}

export function describeHeroSheetShell(
  session: HeroSession,
  options: HeroSheetShellProjectionOptions,
): HeroSheetShellState {
  const hero = heroOf(session)
  const { language } = options
  const title = hero.name ?? ''
  const subtitle = heroSubtitle(hero, language)
  const closeLabel = readMessage('common.close', language)
  const navigationLabel = readMessage('heroSheet.navigation', language)
  const selectLabel = readMessage('heroSheet.select', language)
  const primaryStatsLabel = readMessage('heroSheet.primaryStats', language)
  const mana = heroMana(hero, language)
  const experience = heroExperience(hero, language)
  const stats = describePrimaryStats(hero, language)
  const activeTab = activeHeroSheetTab(session)
  const contentLabel = readMessage(CONTENT_LABELS[activeTab], language)
  const choices = describeHeroSheetChoices(session, language)
  const showsTab = choices.some(
    (choice) => choice.kind === 'tab' && choice.value === activeTab,
  )
  const selectedValue = showsTab ? activeTab : ''
  const commander = describeCommander(hero, options)

  return {
    title,
    subtitle,
    closeLabel,
    navigationLabel,
    selectLabel,
    contentLabel,
    primaryStatsLabel,
    mana,
    experience,
    stats,
    tab: activeTab,
    selectedValue,
    choices,
    commander,
  }
}
