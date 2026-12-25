import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import {
  addGoonkExperienceProfiles,
  levelExperienceProfile,
} from '../../scripts/goonk-experience-profiles.mjs'

const readConfig = (name) =>
  JSON.parse(
    readFileSync(
      new URL(`../../mod/goonk/Content/config/${name}.json`, import.meta.url),
    ),
  )

it('gives every Goonk creature the experience curve of its level', () => {
  const kept = { fullRank10: 1 }
  const profiles = addGoonkExperienceProfiles(
    { 'goonk:adibou': kept },
    {
      adibou: { faction: 'goonk', level: 7 },
      paingpaing: { faction: 'goonk', level: 1 },
      bobope: { faction: 'goonk', level: 6, upgrades: ['bobopeRoyal'] },
      maillemaille: { faction: 'goonk', level: 7, upgrades: ['royal'] },
      maillemailleSolar: { faction: 'goonk', level: 7, upgrades: [] },
      archer: { faction: 'castle', level: 2 },
    },
  )

  expect(profiles['goonk:adibou']).toBe(kept)
  expect(profiles['goonk:archer']).toBeUndefined()
  expect(profiles['goonk:paingpaing']).toEqual({
    fullRank10: 17500,
    rank11Extra: 12250,
    battlePercent: 50,
    experienceMultiplier: 1,
    upgradeMultiplier: 0.75,
  })
  expect(profiles['goonk:bobope'].fullRank10).toBe(105000)
  expect(profiles['goonk:maillemaille'].fullRank10).toBe(122500)
  expect(profiles['goonk:maillemailleSolar'].fullRank10).toBe(147000)
})

it('keeps the committed Goonk experience curves in step with the levels', () => {
  const creatures = readConfig('creatures')
  const profiles = readConfig('era-bridge-experience').creatures

  for (const [creatureId, creature] of Object.entries(creatures)) {
    expect(creature.stackExperience.length).toBeGreaterThan(4)

    const expected = creatureId.startsWith('adibou')
      ? expect.any(Object)
      : levelExperienceProfile(creature)

    expect(profiles['goonk:' + creatureId]).toEqual(expected)
  }
})
