import assert from 'node:assert/strict'

import type { ScreenDefinition } from './material-screen-cases.types.mts'
import type { Locator, Page } from 'playwright'
import type {} from './material-matrix-globals.d.mts'

const nest = {
  id: 150,
  key: 'goonk:dwellingLvl8',
  name: "Adibou's Nest",
  description: 'Allows recruitment of Adibou.',
  cost: [0, 10, 0, 10, 10, 10, 10000],
  allowed: true,
  built: false,
  state: 7,
  missingPrerequisites: [],
}
const royalNest = {
  id: 151,
  key: 'goonk:dwellingUpLvl8',
  name: "Adibou's Royal Nest",
  description: 'Allows recruitment of Royal Adibou.',
  cost: [0, 15, 0, 15, 15, 15, 15000],
  allowed: false,
  built: false,
  state: 8,
  missingPrerequisites: [nest.id],
}
const town = {
  mode: 'town',
  townId: 1,
  armyTownId: 1,
  townName: 'Goonkbourg',
  townFaction: 'goonk',
  buildings: [nest, royalNest],
}
const limitedTown = {
  ...town,
  resources: [20, 20, 20, 20, 20, 20, 10000],
  buildings: [
    { ...nest, allowed: false, built: true, state: 4 },
    { ...royalNest, state: 6, missingPrerequisites: [] },
  ],
}

export const constructionScreenCases = [
  ['town-construction-list', town],
  ['town-construction-built', limitedTown],
  ['town-construction-ready', town],
  ['town-construction-prerequisite', town],
  ['town-construction-prerequisite-ready', town],
  ['town-construction-unaffordable', limitedTown],
  ['town-construction-project-progress', town],
] satisfies ScreenDefinition[]

async function showRequiredBuilding(
  menu: Locator,
  available: Locator,
  locked: Locator,
  followPrerequisite: boolean,
): Promise<void> {
  await available.waitFor()
  await menu.locator('.building-locked [data-ui-accordion-summary]').tap()
  await menu.locator('.building-locked .MuiCollapse-entered').waitFor()
  const royalName = await locked.locator('strong').textContent()
  const requiredName = await available.locator('strong').textContent()
  await locked.tap()
  assert.equal(
    await menu.locator('.building-detail h3').textContent(),
    royalName,
  )
  const prerequisite = menu
    .page()
    .locator(`[data-building-prerequisite="${nest.id}"]`)
  await prerequisite.waitFor()
  assert(await prerequisite.isEnabled())
  if (!followPrerequisite) return
  await prerequisite.tap()
  assert.equal(
    await menu.locator('.building-detail h3').textContent(),
    requiredName,
  )
  assert(await menu.page().locator('[data-building-action]').isEnabled())
}

async function showProjectProgress(
  page: Page,
  menu: Locator,
  available: Locator,
  locked: Locator,
  action: Locator,
): Promise<void> {
  await showRequiredBuilding(menu, available, locked, true)
  await action.tap()
  await page.waitForFunction(
    ({ nestId, royalNestId }) => {
      const snapshot = window.goonkMobileState

      if (snapshot === undefined) {
        throw new Error('Missing town state')
      }

      if (snapshot.buildings === undefined) {
        throw new Error('Missing town buildings')
      }

      if (
        snapshot.buildings.some(
          (building: Record<'id', number> & { built?: boolean }) =>
            building.id === nestId && building.built,
        )
      )
        return true
      const buildings = snapshot.buildings.map((building) => {
        if (building.id === nestId)
          return { ...building, allowed: false, built: true, state: 4 }
        if (building.id === royalNestId)
          return {
            ...building,
            allowed: false,
            state: 5,
            missingPrerequisites: [],
          }
        return building
      })
      window.dispatchEvent(
        new CustomEvent('goonk-state', { detail: { ...snapshot, buildings } }),
      )
      return false
    },
    { nestId: nest.id, royalNestId: royalNest.id },
  )
  await menu.waitFor({ state: 'hidden' })
  await page.locator('.mobile-nav [data-ui=build]:visible').tap()
  const project = menu.locator('.building-project')
  const summary = project.locator('[data-ui-accordion-summary]')
  await summary.waitFor()
  if ((await summary.getAttribute('aria-expanded')) !== 'true')
    await summary.tap()
  await project.locator('.MuiCollapse-entered').waitFor()
  await project
    .locator(`.Mui-completed [data-building-project-step="${nest.id}"]`)
    .waitFor()
  await project
    .locator(
      `[aria-current="step"][data-building-project-step="${royalNest.id}"]`,
    )
    .waitFor()
  assert(await action.isDisabled())
  assert.deepEqual(
    await page.evaluate(() => calls.map((command) => command.slice(0, 2))),
    [[8, nest.id]],
  )
}

export async function showTownConstructionScreen(
  page: Page,
  screen: string,
): Promise<void> {
  if (!screen.startsWith('town-construction-')) return
  const activeSheet = page.locator(
    '.mobile-sheet [data-ui=close-sheet]:visible',
  )
  if (await activeSheet.count()) await activeSheet.tap()
  await page.evaluate(() => {
    window.calls.length = 0
  })

  await page.locator('.mobile-nav [data-ui=build]:visible').tap()
  const menu = page.locator('.building-menu')
  await menu.waitFor()
  const list = menu.locator('.building-list')
  const available = menu.locator(`[data-building-id="${nest.id}"]`)
  const locked = menu.locator(`[data-building-id="${royalNest.id}"]`)
  const action = page.locator('[data-building-action]')

  if (screen === 'town-construction-list') {
    await list.waitFor()
    await available.waitFor()
    await menu.locator('.building-locked [data-ui-accordion-summary]').tap()
    await menu.locator('.building-locked .MuiCollapse-entered').waitFor()
    await locked.waitFor()
  } else if (screen === 'town-construction-built') {
    await menu.locator('[data-building-tab=built]').tap()
    await available.waitFor()
    assert.equal(await locked.count(), 0)
  } else if (screen === 'town-construction-ready') {
    await available.tap()
    await action.waitFor()
    assert(await action.isEnabled())
  } else if (screen.startsWith('town-construction-prerequisite')) {
    await showRequiredBuilding(
      menu,
      available,
      locked,
      screen === 'town-construction-prerequisite-ready',
    )
  } else if (screen === 'town-construction-project-progress') {
    await showProjectProgress(page, menu, available, locked, action)
  } else {
    await locked.tap()
    await action.waitFor()
    assert(await action.isDisabled())
    assert(await menu.locator('.building-reason').isVisible())
  }

  if (screen !== 'town-construction-project-progress')
    assert.deepEqual(await page.evaluate(() => window.calls), [])
  await page.evaluate(async () => {
    await Promise.all(
      [...document.images].map((image) => image.decode().catch(() => {})),
    )
  })
}
