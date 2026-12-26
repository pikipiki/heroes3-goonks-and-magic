export function creatureExperienceProgress(
  rank,
  experience,
  start,
  goal,
  maximumRank,
) {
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
