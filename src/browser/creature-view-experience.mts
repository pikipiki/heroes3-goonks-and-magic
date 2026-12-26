import { creatureExperienceProgress } from './creature-experience-progress.mjs'
import {
  rankNumberFormatter,
  rankPreviewAvailable,
} from './creature-rank-preview.mjs'
import type { ShownUnit, ViewUnit } from './creature-view-state.mjs'
import { speak, textList } from './creature-view-texts.mjs'
import { getLanguage } from './locale-state.mjs'
import {
  creatureStatsMarkup,
  escapeUI,
  ratingMarkup,
} from './ui/material-components.mjs'

export interface ExperiencedUnit extends ViewUnit {
  readonly experienceRank: number
  readonly experiencePerUnit: number
}

const maximumRank = 10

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

function progressMarkup(unit: ExperiencedUnit) {
  const { experienceRank, experiencePerUnit } = unit
  const start = rankThreshold(unit, experienceRank) ?? 0
  const goal = rankThreshold(unit, experienceRank + 1)
  const progress = creatureExperienceProgress(
    experienceRank,
    experiencePerUnit,
    start,
    goal,
    maximumRank,
  )
  if (progress.kind === 'maximum')
    return `<span class="creature-rank__xp-text">${speak('Rang maximal atteint.', 'Maximum rank reached.')}</span>`

  const formatter = rankNumberFormatter(getLanguage() === 'fr')
  const experience = formatter.format(experiencePerUnit)
  if (progress.kind === 'experience')
    return `<span class="creature-rank__xp-text">${experience} XP</span>`

  const label = speak('XP vers le rang ', 'XP to rank ') + (experienceRank + 1)

  return `<span class="creature-rank__xp-text">${experience} / ${formatter.format(progress.goal)} XP</span><progress class="creature-rank__xp" value="${progress.value}" max="${progress.max}" aria-label="${escapeUI(label)}"></progress>`
}

const hasRankPreview = ({ experienceRanks, experienceRank }: ExperiencedUnit) =>
  rankPreviewAvailable(experienceRanks) && !!experienceRanks?.[experienceRank]

function experienceSection(unit: ExperiencedUnit) {
  const { experienceRank, experienceBonuses } = unit
  const label = `${speak('Rang ', 'Rank ')}${experienceRank} / ${maximumRank}`
  const bonuses = experienceBonuses?.length
    ? `<p>${speak('Bonus du rang actuel', 'Current rank bonuses')}</p>${textList(experienceBonuses)}`
    : ''
  const preview = hasRankPreview(unit)
    ? '<div class="creature-rank__host" data-rank-preview-host></div>'
    : ''
  const rating = ratingMarkup({
    value: experienceRank,
    max: maximumRank,
    label,
  })

  return `<section class="creature-abilities creature-experience" data-creature-experience aria-label="${speak('Expérience de la troupe', 'Troop experience')}"><p class="creature-rank__head"><strong>${escapeUI(label)}</strong>${progressMarkup(unit)}</p>${rating}${bonuses}${preview}</section>`
}

export function statisticsMarkup(unit: ExperiencedUnit): string {
  const experience = experienceSection(unit)
  if (!hasRankPreview(unit))
    return `<div class="creature-facts">${creatureStatsMarkup(unit)}${experience}</div>`

  const fields = ['currentHealth', 'remainingShots', 'remainingRetaliations']
  const facts = unit.inCombat ? creatureStatsMarkup(unit, { fields }) : ''

  return `<div class="creature-facts">${facts}${experience}</div><div class="creature-inspection__chart"></div>`
}
