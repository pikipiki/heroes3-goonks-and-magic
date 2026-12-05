import assert from 'node:assert/strict'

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

export const battleInspectionScreenCases = [
  ['battle-inspection-ready', activeBattle],
  ['battle-inspection-waiting', activeBattle],
]

export async function assertBattleInspectionScreen(page, screen, language) {
  const inspect = page.locator('.mobile-nav [data-ui="battle-inspect"]')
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
