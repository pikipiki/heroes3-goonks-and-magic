import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {
  reviewArtifactPrerequisite,
  ARTIFACT_PREREQUISITE_IDS,
  ARTIFACT_PREREQUISITES_REVIEW_CONTRACT as contract,
} from '../scripts/era-bridge/roster8/artifact-prerequisite-sources.mjs'
test(
  'five unresolved artifact actors require exact original CFG and remain review-only',
  { skip: !process.env.TUM_SOURCE },
  () => {
    for (const sourceId of ARTIFACT_PREREQUISITE_IDS) {
      const cfg = fs.readFileSync(
          process.env.TUM_SOURCE + '/Data/Creatures/' + sourceId + '.cfg',
          'utf8',
        ),
        r = reviewArtifactPrerequisite(cfg, { sourceId, contract })
      assert.equal(r.complete, false)
      assert.equal(r.activationAllowed, false)
      assert.equal(r.nativeValidated, false)
      assert(r.pendingMechanics.length)
      assert.throws(() =>
        reviewArtifactPrerequisite(cfg + '\nInventedAbility=1', {
          sourceId,
          contract,
        }),
      )
      assert.throws(() =>
        reviewArtifactPrerequisite(cfg.replace(/Level=\d+/, 'Level=0'), {
          sourceId,
          contract,
        }),
      )
      assert.throws(() =>
        reviewArtifactPrerequisite(cfg, { sourceId, contract: 'unverified' }),
      )
    }
    const ice = reviewArtifactPrerequisite(
      fs.readFileSync(
        process.env.TUM_SOURCE + '/Data/Creatures/347.cfg',
        'utf8',
      ),
      { sourceId: 347, contract },
    )
    assert(ice.pendingMechanics.some((s) => s.startsWith('source flags bit27')))
    assert.equal(ice.fields.Flags, -2013265765)
  },
)
