import type {
  ExperienceProfile,
  GoonkCreature,
} from '../src/scripts/goonk-experience-profiles.mts'

export { levelExperienceProfile } from '../src/scripts/goonk-experience-profiles.mts'

export function addGoonkExperienceProfiles<
  Stored extends Pick<ExperienceProfile, 'fullRank10'>,
>(
  profiles: Record<string, Stored>,
  creatures: Readonly<Record<string, GoonkCreature>>,
): Record<string, Stored | ExperienceProfile>
