import assert from 'node:assert/strict'

export async function placeTroopDuringTactics({ page, wait, viewport }) {
  await wait(
    () =>
      goonkMobileState.tacticsMode &&
      goonkMobileState.canEndTactics &&
      goonkMobileState.canAct,
  )
  const placement = await page.evaluate(async () => {
    const { fitNativeBattle } = await import('/web/battle-scene.mjs')
    const { activeStack, battleCells, focus, heroMana, spellTargeting } =
      goonkMobileState
    const cell = battleCells.find(
      (cell) =>
        cell.reachable &&
        cell.kind < 2 &&
        cell.x === focus.x + 44 &&
        cell.y === focus.y,
    )
    if (!cell) return null
    const surface = document.querySelector('#mobile-scene')
    const bounds = surface.getBoundingClientRect()
    const layout = fitNativeBattle(
      surface.clientWidth,
      surface.clientHeight,
      focus,
      'whole',
    )
    return {
      activeStack,
      cell,
      heroMana,
      spellTargeting,
      clientX: bounds.left + layout.dx + (cell.x - layout.x) * layout.scale,
      clientY: bounds.top + layout.dy + (cell.y - layout.y) * layout.scale,
    }
  })
  assert(placement)
  assert.equal(placement.spellTargeting, false)
  const place = page.locator('.mobile-nav [data-ui=target]')
  assert(await place.isDisabled())
  assert.equal(
    await page.evaluate(
      ({ clientX, clientY }) => document.elementFromPoint(clientX, clientY)?.id,
      placement,
    ),
    'mobile-scene',
  )
  await page.touchscreen.tap(placement.clientX, placement.clientY)
  await place.tap({ timeout: 5000 })
  await wait(
    ({ activeStack, cell }) =>
      goonkMobileState.battleUnits.some(
        (unit) =>
          unit.stackId === activeStack &&
          unit.x === cell.x &&
          unit.y === cell.y,
      ),
    placement,
  )
  assert.equal(
    await page.evaluate(() => goonkMobileState.heroMana),
    placement.heroMana,
  )
  await page.locator('.mobile-nav [data-ui=end-tactics]').tap()
  await page.setViewportSize(viewport)
}
