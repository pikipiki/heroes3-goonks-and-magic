import test from 'node:test'
import assert from 'node:assert/strict'
import {
  canInspectBattle,
  describeBattleInspection,
  inspectionUnits,
} from '../web/battle-inspection.mjs'
test('inspection is available only in a stable manual battle phase', () => {
  const s = { mode: 'battle', manualControl: true, canAct: true }
  assert(canInspectBattle(s))
  for (const patch of [
    { mode: 'creature' },
    { autoCombat: true },
    { manualControl: false },
    { canAct: false },
  ])
    assert.equal(canInspectBattle({ ...s, ...patch }), false)
  assert(canInspectBattle({ ...s, canAct: false, canEndTactics: true }))
})
test('inspection lists distinct allied/enemy stacks without issuing battle orders', () => {
  const state = {
    mode: 'battle',
    canAct: true,
    battleUnits: [
      { stackId: 1, id: 0, name: 'Ally', count: 12 },
      { stackId: 2, id: 0, name: 'Enemy <tag>', count: 3, enemy: true },
      { stackId: 3, count: 0 },
    ],
  }

  assert.equal(inspectionUnits(state).length, 2)
  const { groups } = describeBattleInspection(state)
  const entries = groups.flatMap(({ entries }) => entries)

  assert.deepEqual(
    groups.map(({ entries }) => entries.map(({ stackId }) => stackId)),
    [[1], [2]],
  )
  if (entries[1] === undefined) {
    throw new Error('Missing fixture enemy')
  }

  assert.equal(entries[1].name, 'Enemy <tag>')
  for (const entry of entries) {
    assert.equal(Object.hasOwn(entry, 'battleTarget'), false)
    assert.equal(Object.hasOwn(entry, 'action'), false)
  }
})
