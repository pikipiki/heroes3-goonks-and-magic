interface ArcherProfile {
  fullRank10: number
  rank11Extra: number
  battlePercent: number
  experienceMultiplier: number
  upgradeMultiplier: number
}

interface ArcherTransition {
  phase: string
  fullRank10?: number
  rank11Extra?: number
  experienceMultiplier?: number
}

export const archerContract: 'tum35-archer-final-experience-v1'

export function finalArcherProfile(
  eraId: number,
  profile: ArcherProfile,
  fightValue: number,
  bloodFightValue: number,
): {
  profile: ArcherProfile
  transitions: ArcherTransition[]
  multiplierInstruction: undefined
}
