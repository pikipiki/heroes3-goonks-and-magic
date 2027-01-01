import assert from 'node:assert/strict'
import { advanceDay, cancelDialog } from './wog-four-lots-turns.mjs'
import type { Page } from 'playwright-core'
import type { FourLotsCommand, FourLotsTile } from './wog-four-lots.types.mts'

export async function verifyFleeLoot(
  page: Page,
  command: FourLotsCommand,
  mapTile: FourLotsTile,
): Promise<void> {
  await command(page, 63)
  await page.waitForFunction(() => {
    if (goonkMobileState === undefined) {
      throw new Error('Missing goonkMobileState')
    }

    return goonkMobileState.mode === 'map' && goonkMobileState.turn
  })
  await advanceDay(page, command, 2)
  await command(page, 6)
  await mapTile(page, 19, 14, 1)
  await page.waitForFunction(() => {
    if (goonkMobileState === undefined) {
      throw new Error('Missing goonkMobileState')
    }

    return goonkMobileState.hasPath
  })
  await command(page, 2)
  const dialog = page.locator('.dialog-presentation:visible')
  await dialog
    .getByText(/pursue/i)
    .first()
    .waitFor({ state: 'visible' })
  await cancelDialog(page)
  const offer = dialog
    .getByText(/Gather the treasure left by Peasants/i)
    .first()
  await offer.waitFor({ state: 'visible' })

  const balance = () =>
    page.evaluate(() => {
      if (goonkMobileState === undefined) {
        throw new Error('Missing goonkMobileState')
      }

      if (goonkMobileState.resources === undefined) {
        throw new Error('Missing loot balance')
      }

      if (goonkMobileState.resources[6] === undefined) {
        throw new Error('Missing loot balance')
      }

      if (goonkMobileState.heroes === undefined) {
        throw new Error('Missing loot balance')
      }

      if (goonkMobileState.heroes[0] === undefined) {
        throw new Error('Missing loot balance')
      }

      if (typeof goonkMobileState.heroes[0].movement !== 'number') {
        throw new Error('Missing loot balance')
      }

      const lootBalance = {
        gold: goonkMobileState.resources[6],
        movement: goonkMobileState.heroes[0].movement,
      }

      return lootBalance
    })

  const before = await balance()
  const cost = Math.min(before.movement, 500)
  assert.match(await offer.innerText(), new RegExp(`${cost} movement points`))
  await dialog.locator('[data-dialog-choice="0"]').tap()
  await dialog.locator('[data-dialog-confirm]').tap()
  await dialog
    .getByText(/Your hero gathered the treasure/)
    .first()
    .waitFor({ state: 'visible' })
  await dialog.locator('[data-dialog-confirm]').tap()
  await page.waitForFunction(() => {
    if (goonkMobileState === undefined) {
      throw new Error('Missing goonkMobileState')
    }

    return goonkMobileState.mode === 'map' && goonkMobileState.turn
  })
  const after = await balance()
  assert.equal(after.movement, before.movement - cost)
  assert.ok(after.gold > before.gold)
}
