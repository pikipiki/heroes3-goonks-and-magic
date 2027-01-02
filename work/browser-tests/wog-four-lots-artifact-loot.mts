import assert from 'node:assert/strict'
import {
  advanceDay,
  cancelDialog,
  expectDialog,
  mapTile,
  waitForMap,
} from './wog-four-lots-turns.mjs'
import type { Page } from 'playwright-core'
import type { FourLotsCommand } from './wog-four-lots.types.mts'

async function encounter(
  page: Page,
  command: FourLotsCommand,
  targetX: number,
  targetY: number,
): Promise<boolean> {
  const approach = async () => {
    await command(page, 6)
    await mapTile(page, targetX, targetY, 1)
    await page.waitForFunction(() => {
      if (goonkMobileState === undefined) {
        throw new Error('Missing goonkMobileState')
      }

      return goonkMobileState.hasPath
    })
  }

  await approach()
  const { day, pathTurns } = await page.evaluate(() => {
    if (goonkMobileState === undefined) {
      throw new Error('Missing goonkMobileState')
    }

    if (goonkMobileState.day === undefined) {
      throw new Error('Missing goonkMobileState.day')
    }

    if (goonkMobileState.pathTurns === undefined) {
      throw new Error('Missing goonkMobileState.pathTurns')
    }

    return {
      day: goonkMobileState.day,
      pathTurns: goonkMobileState.pathTurns,
    }
  })
  if (pathTurns > 0) {
    await advanceDay(page, command, day + 1)
    await approach()
  }

  await command(page, 2)
  const notice = await expectDialog(page, /is carrying|pursue/i)
  const message = await page.evaluate(() => {
    if (goonkMobileState === undefined) {
      throw new Error('Missing goonkMobileState')
    }

    if (goonkMobileState.dialogPresentation === undefined) {
      throw new Error('Missing goonkMobileState.dialogPresentation')
    }

    if (goonkMobileState.dialogPresentation.lines === undefined) {
      throw new Error('Missing goonkMobileState.dialogPresentation.lines')
    }

    return goonkMobileState.dialogPresentation.lines.join(' ')
  })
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

async function observeInventory(
  page: Page,
  command: FourLotsCommand,
): Promise<{ axes: number; boots: number }> {
  await command(page, 55)
  await page.waitForFunction(() => {
    if (goonkMobileState === undefined) {
      throw new Error('Missing goonkMobileState')
    }

    return goonkMobileState.mode === 'hero'
  })
  const names = await page.evaluate(() => {
    if (goonkMobileState === undefined) {
      throw new Error('Missing goonkMobileState')
    }

    if (
      goonkMobileState.heroWindow === undefined ||
      goonkMobileState.heroWindow === null
    ) {
      throw new Error('Missing goonkMobileState.heroWindow')
    }

    const equippedNames = [
      ...goonkMobileState.heroWindow.slots,
      ...goonkMobileState.heroWindow.backpack,
    ]
      .filter(({ name, locked }) => name && !locked)
      .map(({ name }) => name)

    return equippedNames
  })
  await command(page, 63)
  await waitForMap(page)

  return {
    axes: names.filter((name) => {
      if (name === undefined) {
        throw new Error('Missing artifact name')
      }

      return /Centaur.*Axe/.test(name)
    }).length,
    boots: names.filter((name) => {
      if (name === undefined) {
        throw new Error('Missing artifact name')
      }

      return /Boots of Speed/.test(name)
    }).length,
  }
}

export async function verifyArtifactLoot(
  page: Page,
  command: FourLotsCommand,
): Promise<void> {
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
