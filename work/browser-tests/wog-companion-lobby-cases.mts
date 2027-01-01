import { orderCodes } from '../../src/browser/engine/order-codes.mts'
import assert from 'node:assert/strict'
import { selectHeroTab } from './native-ui-actions.mjs'
import type { Page } from 'playwright-core'
import type {
  CompanionLobbyFrame,
  CompanionLobbyScenario,
  ResurrectionScenario,
} from './wog-companion-lobby-cases.types.mts'

declare const goonkMobileState: CompanionLobbyFrame

export async function testCompanionLobby({
  boot,
  page,
  wait,
  state,
  sheet,
  startBattle,
  resolve,
  command,
  save,
  report,
}: CompanionLobbyScenario): Promise<void> {
  await boot({
    enabled: false,
    companionChoice: 1,
    bannerInventory: true,
    viewport: { width: 390, height: 844 },
    artifactLanguage: 'fr',
  })
  const hero = await sheet()
  assert(hero.henchman && !hero.henchman.unit)
  await selectHeroTab(page(), 'henchman')
  await page()
    .locator('[data-henchman-action="0"][data-henchman-slot="0"]')
    .tap()
  await wait(
    () => goonkMobileState.heroWindow?.henchman?.unit?.key === 'core:peasant',
  )
  await page().locator('[data-henchman-action="3"]').tap()
  await wait(() => goonkMobileState.heroWindow?.henchman?.bannerStyle === 0)
  await checkSheetWidth(page())
  await page().setViewportSize({ width: 844, height: 390 })
  await checkSheetWidth(page())
  await command(orderCodes.closeHero)
  await wait(() => goonkMobileState.mode === 'map')

  await startBattle()
  const actor = (await state()).battleUnits.find(
    (unit) => unit.armySlot === -6 && !unit.enemy,
  )
  assert.equal(actor?.key, 'core:peasant')
  assert.equal(actor.count, 1)
  await resolve()
  const battleCompanion = (await sheet()).henchman
  if (battleCompanion === undefined) {
    throw new Error('Missing companion')
  }

  assert(battleCompanion.alive && battleCompanion.experience > 0)
  assert.equal(battleCompanion.bannerStyle, 0)
  await command(orderCodes.closeHero)
  await wait(() => goonkMobileState.mode === 'map')
  const bytes = await save()
  await page().close()

  await boot({ save: bytes, enabled: false })
  const restored = (await sheet()).henchman
  if (restored === undefined || restored.unit === undefined) {
    throw new Error('Missing companion')
  }

  assert.equal(restored.unit.key, 'core:peasant')
  assert.equal(restored.experience, battleCompanion.experience)
  assert.equal(restored.bannerStyle, 0)
  await selectHeroTab(page(), 'henchman')
  await page()
    .locator('[data-henchman-action="0"][data-henchman-slot="1"]')
    .tap()
  await wait(
    () => goonkMobileState.heroWindow?.henchman?.unit?.key === 'core:archangel',
  )
  await page().close()
  report.scenarios.push(
    'lobby-companion-choice-selection-banner-battle-and-reload',
  )

  await testResurrection({ boot, page, wait, state, sheet })
  report.scenarios.push('lobby-companion-choice-town-resurrection')

  await boot({ enabled: true, companionChoice: 0 })
  assert(!(await sheet()).henchman)
  assert.equal(await page().locator('[data-hero-tab="henchman"]').count(), 0)
  await page().close()
  report.scenarios.push('lobby-companion-choice-off-overrides-installed-module')
}

async function checkSheetWidth(page: Page): Promise<void> {
  const { visible, scrollable } = await page
    .locator('.hero-equipment-page')
    .evaluate((panel) => ({
      visible: panel.clientWidth,
      scrollable: panel.scrollWidth,
    }))
  assert(visible > 0 && scrollable <= visible + 1)
}

async function testResurrection({
  boot,
  page,
  wait,
  state,
  sheet,
}: ResurrectionScenario): Promise<void> {
  await boot({
    enabled: false,
    companionChoice: 1,
    dead: true,
    inTown: true,
  })
  const { henchman } = await sheet()
  assert(henchman?.unit && !henchman.alive && henchman.canResurrect)
  const gold = (await state()).resources[6]
  await selectHeroTab(page(), 'henchman')
  await page().locator('[data-henchman-action="2"]').tap()
  await wait(() => goonkMobileState.heroWindow?.henchman?.alive)
  assert.equal((await state()).resources[6], gold - henchman.resurrectionCost)
  await page().close()
}
