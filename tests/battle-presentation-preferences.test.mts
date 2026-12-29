import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  defaultBattleView,
  setDefaultBattleView,
} from '../web/battle-preferences.mjs'
import { pickVerticalUnit } from '../web/battle-vertical.mjs'
test('battle view persists as an explicit default and invalid stored values fall back to classic', () => {
  const map = new Map<string, string>(),
    storage = {
      getItem: (k: string) => map.get(k),
      setItem: (k: string, v: string) => map.set(k, v),
    }
  assert.equal(defaultBattleView(storage), 'classic')
  setDefaultBattleView('vertical', storage)
  assert.equal(defaultBattleView(storage), 'vertical')
  setDefaultBattleView('classic', storage)
  assert.equal(defaultBattleView(storage), 'classic')
  assert.equal(setDefaultBattleView('invalid', storage), 'classic')
  assert.equal(
    defaultBattleView({
      getItem() {
        throw Error('unavailable')
      },
    }),
    'classic',
  )
})
test('visible target reticle selects an enemy hidden behind a larger ally', () => {
  const enemy = { stackId: 2, enemy: true },
    ally = { stackId: 1 }
  const units = [
    { unit: enemy, left: 10, right: 40, top: 10, bottom: 60 },
    { unit: ally, left: 0, right: 100, top: 0, bottom: 100 },
  ]
  assert.equal(
    pickVerticalUnit({ x: 45, y: 15 }, units, [
      { unit: enemy, x: 45, y: 15, r: 14 },
    ]),
    enemy,
  )
  assert.equal(pickVerticalUnit({ x: 90, y: 90 }, units, []), ally)
  assert.equal(pickVerticalUnit({ x: 200, y: 200 }, units, []), undefined)
})
