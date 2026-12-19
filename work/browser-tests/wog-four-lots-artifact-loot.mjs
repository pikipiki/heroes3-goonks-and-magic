import assert from 'node:assert/strict'
import {
  advanceDay,
  cancelDialog,
  expectDialog,
  mapTile,
  waitForMap,
} from './wog-four-lots-turns.mjs'

async function encounter(page, command, targetX, targetY) {
  const approach = async () => {
    await command(page, 6)
    await mapTile(page, targetX, targetY, 1)
    await page.waitForFunction(() => goonkMobileState.hasPath)
  }
  await approach()
  const { day, pathTurns } = await page.evaluate(() => ({
    day: goonkMobileState.day,
    pathTurns: goonkMobileState.pathTurns,
  }))
  if (pathTurns > 0) {
    await advanceDay(page, command, day + 1)
    await approach()
  }
  await command(page, 2)
  const notice = await expectDialog(page, /is carrying|pursue/i)
  const message = await page.evaluate(() =>
    goonkMobileState.dialogPresentation.lines.join(' '),
  )
  const artifact = /is carrying/.test(message)
  if (artifact) {
    assert.match(message, /Pikemen.*Centaur.*Axe/)
    await notice.locator('[data-dialog-confirm]').tap()
    await expectDialog(page, /pursue/i)
  }
  await cancelDialog(page)
  if (artifact) {
    await expectDialog(page, /found treasure|Centaur.*Axe/i)
    await notice.locator('[data-dialog-confirm]').tap()
  }
  await waitForMap(page)
  return artifact
}

async function observeInventory(page, command) {
  await command(page, 55)
  await page.waitForFunction(() => goonkMobileState.mode === 'hero')
  const names = await page.evaluate(() =>
    [
      ...goonkMobileState.heroWindow.slots,
      ...goonkMobileState.heroWindow.backpack,
    ]
      .filter(({ name, locked }) => name && !locked)
      .map(({ name }) => name),
  )
  await command(page, 63)
  await waitForMap(page)
  return {
    axes: names.filter((name) => /Centaur.*Axe/.test(name)).length,
    boots: names.filter((name) => /Boots of Speed/.test(name)).length,
  }
}

export async function verifyArtifactLoot(page, command) {
  const before = await observeInventory(page, command)
  for (let index = 0; index < 16; ++index) {
    const row = Math.floor(index / 4)
    const column = row % 2 ? 3 - (index % 4) : index % 4
    const targetX = 6 + column * 4
    const targetY = 14 + row * 4
    if (!(await encounter(page, command, targetX, targetY))) continue
    assert.deepEqual(await observeInventory(page, command), {
      axes: before.axes + 1,
      boots: before.boots,
    })
    return
  }
  throw new Error('No eligible guard received the allowed treasure artifact')
}
