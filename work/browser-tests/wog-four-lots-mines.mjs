import assert from 'node:assert/strict'
import { readCompletedNativeSave } from './native-save-completed.mjs'
import { nativeJsonSubtree } from './native-save-json-proof.mjs'
import { advanceDay, reloadAtDay } from './wog-four-lots-turns.mjs'

async function checkpoint(page, command) {
  const save = await readCompletedNativeSave(page, (...args) =>
    command(page, ...args),
  )
  const { node } = nativeJsonSubtree(save, 'limitedMines')
  assert.equal(node.type, 5)
  assert.equal(node.value.length, 1)
  const reserve = node.value[0].node
  assert.equal(reserve.type, 6)
  return { save, remaining: reserve.value }
}

export async function verifyLimitedMine(page, command) {
  await command(page, 63)
  await page.waitForFunction(
    () => goonkMobileState.mode === 'map' && goonkMobileState.turn,
  )
  const initial = await checkpoint(page, command)
  const reserve = initial.remaining
  assert.ok(
    reserve >= 10 && reserve <= 20,
    `Unexpected starting reserve ${reserve}`,
  )
  const gems = () =>
    page.evaluate(() => {
      const index = goonkMobileState.resourceTypes.findIndex(
        ({ key }) => key === 'gems' || key === 'core:gems',
      )
      return goonkMobileState.resources[index]
    })
  const initialGems = await gems()
  assert.ok(Number.isInteger(initialGems))
  const middle = Math.floor(reserve / 2)
  for (let elapsed = 1; elapsed <= reserve + 2; ++elapsed) {
    const day = elapsed + 1
    await advanceDay(page, command, day)
    const expected = initialGems + Math.min(elapsed, reserve)
    assert.equal(await gems(), expected, `Gem balance on day ${day}`)
    if (elapsed === middle) {
      const partial = await checkpoint(page, command)
      assert.equal(partial.remaining, reserve - elapsed)
      await reloadAtDay(page, command, day, partial.save)
      assert.equal(await gems(), expected, 'Loading did not pay the mine again')
    }
  }
  const exhausted = await checkpoint(page, command)
  assert.equal(exhausted.remaining, 0)
  return reserve
}
