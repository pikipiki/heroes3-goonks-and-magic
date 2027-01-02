import assert from 'node:assert/strict'

import type { ScreenDefinition } from './material-screen-cases.types.mts'
import type { Locator, Page } from 'playwright'
import type {} from './material-matrix-globals.d.mts'

const ally = {
  id: 2,
  stackId: 12,
  name: 'Archer',
  count: 15,
  x: 230,
  y: 240,
  health: 10,
  currentHealth: 6,
  maximumHealth: 10,
}
const enemy = {
  id: 54,
  stackId: 21,
  name: 'Goblin',
  count: 8,
  x: 450,
  y: 366,
  health: 5,
  enemy: true,
}
const activeBattle = {
  mode: 'battle',
  round: 1,
  canAct: true,
  heroCanCast: true,
  activeStack: ally.stackId,
  activeUnit: ally,
  battleUnits: [ally, enemy],
  battleCells: [],
}
const catapult = { ...ally, key: 'core:catapult', name: 'Catapult' }
const wallTargets = [
  { x: 542, y: 280, hex: 28, actionLabel: 'Attack', siegeTarget: true },
  { x: 586, y: 280, hex: 29, actionLabel: 'Attack', siegeTarget: true },
]

export const battleInspectionScreenCases = [
  ['battle-inspection-ready', activeBattle],
  ['battle-inspection-waiting', activeBattle],
  [
    'battle-inspection-illegal-spell-target',
    {
      ...activeBattle,
      heroHasSpellbook: true,
      spellTargeting: true,
      selectedSpell: 'Magic Arrow',
      battleCells: [
        { hex: 12, x: ally.x, y: ally.y, spellTarget: false },
        { hex: 36, x: enemy.x, y: enemy.y, spellTarget: true },
      ],
    },
  ],
  [
    'battle-inspection-wall-target',
    {
      ...activeBattle,
      activeUnit: catapult,
      battleUnits: [catapult, enemy],
      battleCells: wallTargets,
    },
  ],
] satisfies ScreenDefinition[]

async function openBattleTargetPicker(page: Page): Promise<Locator> {
  const nav = page.locator('.mobile-nav')
  const targets = nav.locator('[data-ui="targets"]')
  await targets.waitFor({ state: 'attached' })
  if (!(await targets.isVisible())) {
    await nav.locator('.ui-overflow-trigger').tap()
  }
  await targets.tap()
  return nav
}

async function assertIllegalSpellTarget(
  page: Page,
  language: string,
): Promise<void> {
  const nav = await openBattleTargetPicker(page)
  const confirm = nav.locator('[data-ui="target-picker-confirm"]')
  await confirm.waitFor()
  assert(await confirm.isEnabled())
  const enemyName = language === 'fr' ? 'Gobelin' : 'Goblin'
  const confirmLabel = await confirm.textContent()

  if (confirmLabel === null) {
    throw new Error('Missing battle target label')
  }

  assert(confirmLabel.includes(enemyName))
  assert.equal(
    await nav.locator('[data-target-select]').inputValue(),
    '450,366',
  )
  await nav.locator('.ui-split-button__toggle').press('Enter')
  const menu = page.getByRole('menu')
  const unavailable = menu.getByRole('menuitem', {
    name: language === 'fr' ? /Arbalétrier/ : /Archer/,
  })
  await unavailable.waitFor()
  assert(await unavailable.isDisabled())
  const unavailableLabel = await unavailable.textContent()

  if (unavailableLabel === null) {
    throw new Error('Missing battle target label')
  }

  assert.match(
    unavailableLabel,
    language === 'fr' ? /Sort impossible/ : /Cannot target/,
  )
  assert(
    await menu
      .getByRole('menuitem', { name: new RegExp(enemyName) })
      .isEnabled(),
  )
  assert.equal(
    await page.evaluate(() => calls.some(([command]) => command === 14)),
    false,
  )
}

async function assertWallTarget(page: Page, language: string): Promise<void> {
  const nav = await openBattleTargetPicker(page)
  const target = nav.locator('[data-target-select]')
  assert.equal(await target.inputValue(), '542,280')
  await nav.locator('.ui-split-button__toggle').press('Enter')
  const french = language === 'fr'
  const wallName = french ? /Section de rempart 2/ : /Wall section 2/
  const secondWall = page.getByRole('menuitem', { name: wallName })
  await secondWall.tap()
  await secondWall.waitFor({ state: 'detached' })
  assert.equal(await target.inputValue(), '586,280')

  const confirm = nav.locator('[data-ui="target-picker-confirm"]')
  assert(await confirm.isEnabled())
  assert(await confirm.locator('.siege-target-icon').isVisible())
  const wallLabel = await confirm.textContent()

  if (wallLabel === null) {
    throw new Error('Missing battle target label')
  }

  assert.match(
    wallLabel,
    french ? /Attaquer.*Section de rempart 2/ : /Attack.*Wall section 2/,
  )
  assert.equal(
    await page.evaluate(() => calls.some(([command]) => command === 14)),
    false,
  )
}

export async function assertBattleInspectionScreen(
  page: Page,
  screen: string,
  language: string,
): Promise<void> {
  if (screen === 'battle-inspection-wall-target') {
    await assertWallTarget(page, language)
    return
  }
  if (screen === 'battle-inspection-illegal-spell-target') {
    await assertIllegalSpellTarget(page, language)
    return
  }
  const inspect = page.locator('.mobile-nav [data-ui="battle-inspect"]')
  await inspect.waitFor({ state: 'attached' })
  if (!(await inspect.isVisible())) {
    await page.locator('.mobile-nav > .ui-overflow-trigger').tap()
  }
  await inspect.tap()
  const panel = page.locator('.mobile-sheet:has(.battle-inspection-help)')
  const french = language === 'fr'
  await panel
    .getByRole('heading', {
      name: french ? 'Inspecter les créatures' : 'Inspect creatures',
      exact: true,
    })
    .waitFor()

  const cards = panel.locator('[data-inspect-stack]')
  assert.equal(await cards.count(), 2)
  const allied = panel.locator(`[data-inspect-stack="${ally.stackId}"]`)
  const opposing = panel.locator(`[data-inspect-stack="${enemy.stackId}"]`)
  assert.match(await allied.innerText(), /× 15 · 6\/10/)
  assert.match(await opposing.innerText(), /× 8 · 5\/5/)
  const waiting = screen === 'battle-inspection-waiting'
  if (waiting) {
    await page.evaluate(
      (state) =>
        window.dispatchEvent(
          new CustomEvent('goonk-state', {
            detail: { ...state, turn: false, canAct: false },
          }),
        ),
      activeBattle,
    )
  }
  assert.equal(await allied.isDisabled(), waiting)
  assert.equal(await opposing.isDisabled(), waiting)
  assert.equal(
    await page.evaluate(() =>
      calls.some(([command]) => [14, 114].includes(command)),
    ),
    false,
  )
}
