import { test } from 'node:test'
import assert from 'node:assert/strict'
import { battleCapabilities } from '../web/battle-phase.mjs'
test('Tactics permits placement and ending the phase, never casting, waiting or defending', () => {
  const c = battleCapabilities({
    mode: 'battle',
    canAct: true,
    tacticsMode: true,
    canEndTactics: true,
    round: 0,
    canUseMagic: true,
  })
  assert.equal(c.move, true)
  assert.equal(c.endTactics, true)
  assert.equal(c.magic, false)
  assert.equal(c.combatReady, false)
})
test('An end-of-placement acknowledgement does not enable combat actions before round one', () => {
  const c = battleCapabilities({
    canAct: true,
    tacticsMode: false,
    round: 0,
    canUseMagic: false,
  })
  assert.equal(c.combatReady, false)
  assert.equal(c.move, false)
  assert.equal(c.magic, false)
})
test('Combat magic follows the native permission and remains disabled during animations', () => {
  assert.equal(
    battleCapabilities({
      canAct: true,
      tacticsMode: false,
      round: 1,
      canUseMagic: true,
    }).magic,
    true,
  )
  assert.equal(
    battleCapabilities({ canAct: true, round: 1, canUseMagic: false }).magic,
    false,
  )
  assert.equal(
    battleCapabilities({ canAct: false, round: 1, canUseMagic: true }).magic,
    false,
  )
  assert.equal(
    battleCapabilities({
      tacticsMode: true,
      canAct: false,
      canEndTactics: true,
    }).endTactics,
    true,
  )
})
test('Team autocombat remains available while no creature accepts orders', async () => {
  const { battleTeamCapabilities } = await import('../web/battle-phase.mjs')
  assert.equal(
    battleTeamCapabilities({
      mode: 'battle',
      canAct: false,
      round: 1,
      canAutoCombat: true,
      autoCombat: true,
    }).auto,
    true,
  )
  assert.equal(
    battleTeamCapabilities({
      mode: 'battle',
      canAct: false,
      round: 1,
      canAutoCombat: true,
    }).retreat,
    false,
  )
})
test('Team controls respect native retreat and autocombat permissions', async () => {
  const { battleTeamCapabilities } = await import('../web/battle-phase.mjs')
  const s = {
    mode: 'battle',
    round: 1,
    canAct: true,
    canRetreat: true,
    canAutoCombat: true,
  }
  assert.deepEqual(battleTeamCapabilities(s), { retreat: true, auto: true })
  assert.equal(
    battleTeamCapabilities({ ...s, canRetreat: false }).retreat,
    false,
  )
  assert.equal(
    battleTeamCapabilities({ ...s, autoCombat: true }).retreat,
    false,
  )
  assert.equal(
    battleTeamCapabilities({ ...s, canAutoCombat: false }).auto,
    false,
  )
  assert.deepEqual(battleTeamCapabilities({ ...s, mode: 'dialog' }), {
    retreat: false,
    auto: false,
  })
})
test('Autocombat owns creature orders even if a native actor is still published during handoff', () => {
  const cap = battleCapabilities({
    mode: 'battle',
    round: 1,
    canAct: true,
    canUseMagic: true,
    autoCombat: true,
  })
  assert.equal(cap.combatReady, false)
  assert.equal(cap.move, false)
  assert.equal(cap.magic, false)
  assert.equal(
    battleCapabilities({
      tacticsMode: true,
      canAct: true,
      canEndTactics: true,
      autoCombat: true,
    }).endTactics,
    false,
  )
})

test('Manual casting stays locked until AI ownership is released, even after the auto flag clears', () => {
  const handoff = {
    mode: 'battle',
    round: 2,
    canAct: true,
    autoCombat: false,
    manualControl: false,
    canUseMagic: true,
  }
  assert.equal(battleCapabilities(handoff).magic, false)
  assert.equal(battleCapabilities(handoff).move, false)
  assert.equal(
    battleCapabilities({ ...handoff, spellTargeting: true }).targeting,
    false,
  )
  assert.equal(
    battleCapabilities({ ...handoff, manualControl: true }).magic,
    true,
  )
})
