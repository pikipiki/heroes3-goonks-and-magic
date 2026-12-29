import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  createMapSettings,
  parseMapSettings,
  MAP_SETTINGS_KEY,
} from '../web/map-settings.mjs'
test('Movement preferences apply to both camps and stale acknowledgements cannot overwrite a newer choice', () => {
  const sent: { moveTime: number; hideEnemyMoves: boolean }[] = [],
    values = new Map<string, string>(),
    storage = {
      getItem: (k: string) => values.get(k),
      setItem: (k: string, v: string) => values.set(k, v),
    },
    p = createMapSettings({ send: (v) => sent.push({ ...v }), storage })
  assert.equal(p.change({ moveTime: 50 }), false)
  p.observe({ moveTime: 150, enemyMoveTime: 150 })
  p.change({ moveTime: 50 })
  p.change({ hideEnemyMoves: true })
  p.observe({ moveTime: 50, enemyMoveTime: 50 })
  assert.equal(p.current.pending, true)
  assert.equal(p.current.hideEnemyMoves, true)
  p.observe({ moveTime: 50, enemyMoveTime: -1 })
  assert.equal(p.current.pending, false)
  assert.deepEqual(parseMapSettings(values.get(MAP_SETTINGS_KEY)), {
    moveTime: 50,
    hideEnemyMoves: true,
  })
  assert.equal(sent.length, 2)
  const restored = createMapSettings({
    send: (v) => sent.push({ ...v }),
    storage,
  })
  restored.observe({ moveTime: 150, enemyMoveTime: 150 })
  assert.deepEqual(sent.at(-1), { moveTime: 50, hideEnemyMoves: true })
})
test('Invalid saved settings are ignored and native instant speed stays available', () => {
  assert.equal(parseMapSettings('{bad'), null)
  assert.equal(parseMapSettings({ moveTime: -1, hideEnemyMoves: false }), null)
  const sent: { moveTime: number; hideEnemyMoves: boolean }[] = [],
    p = createMapSettings({
      send: (v) => sent.push(v),
      storage: { getItem: () => '{bad', setItem() {} },
    })
  p.observe({ moveTime: 0, enemyMoveTime: 0 })
  assert.equal(p.current.moveTime, 0)
  assert.equal(sent.length, 0)
})
