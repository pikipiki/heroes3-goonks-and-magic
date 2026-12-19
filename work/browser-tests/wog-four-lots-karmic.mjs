import assert from 'node:assert/strict'
import { readCompletedNativeSave } from './native-save-completed.mjs'
import { nativeJsonSubtree } from './native-save-json-proof.mjs'
import { advanceDay, finishBattle } from './wog-four-lots-turns.mjs'

export async function verifyKarmicBattle(page, command, mapTile) {
  await advanceDay(page, command, 3)
  await command(page, 55)
  await page.waitForFunction(() => goonkMobileState.mode === 'hero')
  const experience = () =>
    page.evaluate(() => goonkMobileState.heroWindow.experience)
  const before = await experience()
  await command(page, 63)
  await page.waitForFunction(
    () => goonkMobileState.mode === 'map' && goonkMobileState.turn,
  )
  await command(page, 6)
  await mapTile(page, 19, 17, 1)
  await page.waitForFunction(() => goonkMobileState.hasPath)
  await command(page, 2)
  await page.waitForFunction(() => goonkMobileState.mode === 'battle')
  await command(page, 15)
  await page.waitForFunction(
    () => goonkMobileState.mode === 'battle' && goonkMobileState.canAct,
  )
  const defenders = await page.evaluate(() =>
    goonkMobileState.battleUnits
      .filter(({ enemy }) => enemy)
      .map(({ count, key }) => ({ count, key })),
  )
  const guard = defenders.findIndex(
    ({ count, key }) => key === 'core:peasant' && count === 1,
  )
  assert.notEqual(guard, -1, 'The map guard must be present in combat')
  defenders.splice(guard, 1)
  const formation = new Map([
    [6, 2],
    [3, 4],
    [1, 8],
    [2, 2],
  ])
  await command(page, 44, 1)
  await finishBattle(page, command)
  const save = await readCompletedNativeSave(page, (...args) =>
    command(page, ...args),
  )
  const { node } = nativeJsonSubtree(save, 'karmicBattles')
  assert.equal(node.type, 5)
  assert.ok(node.value.some(({ node: counter }) => counter.value === 2))
  assert.ok(formation.has(defenders.length), JSON.stringify(defenders))
  assert.ok(
    defenders.every(({ count }) => count === formation.get(defenders.length)),
  )
  await command(page, 55)
  await page.waitForFunction(() => goonkMobileState.mode === 'hero')
  assert.ok((await experience()) > before + 1)
  await command(page, 63)
  await page.waitForFunction(
    () => goonkMobileState.mode === 'map' && goonkMobileState.turn,
  )
}
