import { creatureExperienceProgress } from './creature-experience-progress.mjs'
import {
  rankNumberFormatter,
  rankPreviewAvailable,
} from './creature-rank-preview.mjs'
import { getLanguage } from './locale-state.mjs'
import { abilityLines } from './creature-view-texts.mjs'
import { creatureStatDisplayRows } from './ui/data-display.mjs'
import { readMessage } from './ui/mui-runtime.mjs'

import type { ShownUnit, ViewUnit } from './creature-view-state.mjs'
import type {
  CreatureExperienceProps,
  CreatureExperienceProgressView,
} from '../components/creature/CreatureExperience/CreatureExperience.types.js'

export interface ExperiencedUnit extends ViewUnit {
  readonly experienceRank: number
  readonly experiencePerUnit: number
}

const MAXIMUM_RANK = 10
const FULL_PROGRESS = 100
const COMBAT_FIELDS = [
  'currentHealth',
  'remainingShots',
  'remainingRetaliations',
]

export const hasCreatureExperience = (
  unit: ShownUnit,
): unit is ExperiencedUnit =>
  unit?.experienceEnabled !== false &&
  Number.isInteger(unit?.experiencePerUnit) &&
  Number.isInteger(unit?.experienceRank)

const rankThreshold = (
  { experienceRanks }: ExperiencedUnit,
  wanted: number,
) => {
  const threshold = experienceRanks?.find(
    ({ rank }) => rank === wanted,
  )?.threshold

  return Number.isInteger(threshold) ? threshold : undefined
}

function experienceProgress(unit: ExperiencedUnit): {
  readonly experienceText: string
  readonly progress: CreatureExperienceProgressView | null
} {
  const { experienceRank, experiencePerUnit } = unit
  const language = getLanguage()
  const nextRank = experienceRank + 1
  const start = rankThreshold(unit, experienceRank) ?? 0
  const goal = rankThreshold(unit, nextRank)
  const progressState = creatureExperienceProgress(
    experienceRank,
    experiencePerUnit,
    start,
    goal,
    MAXIMUM_RANK,
  )
  if (progressState.kind === 'maximum') {
    const experienceText = readMessage('creatureDetail.maximumRank', language)

    return { experienceText, progress: null }
  }

  const formatter = rankNumberFormatter(language === 'fr')
  const experience = formatter.format(experiencePerUnit)
  if (progressState.kind === 'experience') {
    const experienceText = `${experience} XP`

    return { experienceText, progress: null }
  }

  const labelTemplate = readMessage('creatureDetail.xpToRank', language)
  const label = labelTemplate.replace('{rank}', String(nextRank))
  const relative = (progressState.value / progressState.max) * FULL_PROGRESS
  const percent = Math.max(0, Math.min(FULL_PROGRESS, relative))
  const displayedGoal = formatter.format(progressState.goal)
  const experienceText = `${experience} / ${displayedGoal} XP`
  const progress = { label, percent }

  return { experienceText, progress }
}

function hasRankPreview({
  experienceRanks,
  experienceRank,
}: ExperiencedUnit): boolean {
  const available = rankPreviewAvailable(experienceRanks)

  return available && Boolean(experienceRanks?.[experienceRank])
}

function visibleStats(
  unit: ExperiencedUnit,
  hasPreview: boolean,
): CreatureExperienceProps['stats'] {
  if (!hasPreview) {
    return creatureStatDisplayRows(unit)
  }

  return unit.inCombat ? creatureStatDisplayRows(unit, COMBAT_FIELDS) : null
}

export function creatureExperienceView(
  unit: ExperiencedUnit,
): CreatureExperienceProps {
  const language = getLanguage()
  const rank = unit.experienceRank
  const title = readMessage('creatureDetail.rank', language)
  const rankLabel = `${title} ${rank} / ${MAXIMUM_RANK}`
  const sectionLabel = readMessage('creatureDetail.experienceSection', language)
  const bonusesLabel = readMessage('creatureDetail.currentBonuses', language)
  const bonuses = abilityLines(unit.experienceBonuses)
  const hasPreview = hasRankPreview(unit)
  const stats = visibleStats(unit, hasPreview)
  const { experienceText, progress } = experienceProgress(unit)
  const maximumRank = MAXIMUM_RANK

  return {
    stats,
    sectionLabel,
    rankLabel,
    rank,
    maximumRank,
    experienceText,
    progress,
    bonusesLabel,
    bonuses,
    hasPreview,
  }
}
