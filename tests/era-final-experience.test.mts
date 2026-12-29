import test from 'node:test'
import assert from 'node:assert/strict'
import { finalArcherProfile } from '../scripts/era-bridge/creatures/archer-profiles.mjs'
const p = {
  fullRank10: 122500,
  rank11Extra: 12250,
  battlePercent: 20,
  experienceMultiplier: 1,
  upgradeMultiplier: 0.75,
}
test('BloodDragon threshold is inclusive and leaves other profile fields intact', () => {
  assert.equal(finalArcherProfile(27, p, 4987, 4987).profile.fullRank10, 147000)
  assert.deepEqual(finalArcherProfile(27, p, 4986, 4987).profile, p)
  assert.equal(finalArcherProfile(27, p, 4987, 4987).profile.battlePercent, 20)
})
test('final inited hook supersedes supreme dragon exception', () => {
  const r: {
    transitions: {
      phase: string
      experienceMultiplier: number
      fullRank10?: number
    }[]
    profile: {
      fullRank10: number
      rank11Extra: number
      battlePercent: number
      experienceMultiplier: number
      upgradeMultiplier: number
    }
  } = finalArcherProfile(346, { ...p, experienceMultiplier: 0.5 }, 300000, 4987)
  assert.deepEqual(
    r.transitions.filter((x) => x.fullRank10).map((x) => x.fullRank10),
    [147000, 164500, 147000],
  )
  assert.equal(r.profile.rank11Extra, 14700)
  assert.equal(r.profile.experienceMultiplier, 0.5)
})
test('dragonling exceptions apply below FightValue threshold', () => {
  assert.equal(finalArcherProfile(341, p, 400, 4987).profile.fullRank10, 122500)
  assert.equal(finalArcherProfile(343, p, 760, 4987).profile.fullRank10, 147000)
})
test('M500 applies source-exact binary32 500/1000 to all three explicit IDs', () => {
  for (const id of [220, 346, 347])
    assert.equal(
      finalArcherProfile(id, p, 110, 4987).profile.experienceMultiplier,
      0.5,
    )
  assert.equal(
    finalArcherProfile(219, p, 110, 4987).profile.experienceMultiplier,
    1,
  )
})
test('all optional pre-hook FightValue multipliers stay below the boundary', () => {
  for (const [v, m] of [
    [274, 105],
    [720, 110],
    [169, 105],
    [190, 105],
    [170, 105],
    [95, 105],
  ] satisfies [number, number][])
    assert(Math.trunc((v * m) / 100) < 4987)
})
