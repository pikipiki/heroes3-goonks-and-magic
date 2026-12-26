import type { CreatureExperienceProgress } from './creature-experience-progress.types.mts'

export function creatureExperienceProgress(
  rank: number,
  experience: number,
  start: number,
  goal: number | undefined,
  maximumRank: number,
): CreatureExperienceProgress {
  if (rank >= maximumRank) {
    return { kind: 'maximum' }
  }

  if (goal === undefined) {
    return { kind: 'experience', experience }
  }

  const value = Math.max(0, experience - start)
  const maximum = Math.max(1, goal - start)

  return { kind: 'progress', experience, goal, value, max: maximum }
}
