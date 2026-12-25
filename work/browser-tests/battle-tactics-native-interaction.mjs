import assert from 'node:assert/strict'
import { expect } from '../../tests/quality/node_modules/playwright/test.mjs'
import { fitNativeBattle } from '../../generated/web/battle-scene.mjs'

const phrases = {
  en: { place: '✓ Place', fight: /Fight$/ },
  fr: { place: '✓ Placer', fight: /Combattre$/ },
}
const neighbourDistance = 44

async function tapBattleCell({ page, engine }, cell) {
  const scene = await page.getByRole('main').boundingBox()
  const layout = fitNativeBattle(
    scene.width,
    scene.height,
    engine.current().focus,
    'whole',
  )
  await page.touchscreen.tap(
    scene.x + layout.dx + (cell.x - layout.x) * layout.scale,
    scene.y + layout.dy + (cell.y - layout.y) * layout.scale,
  )
}

export async function placeTroopDuringTactics(journey, language) {
  const { page, engine } = journey
  const words = phrases[language]
  const { activeStack, battleCells, focus, heroMana, spellTargeting } =
    await engine.until(
      (state) =>
        state.mode === 'battle' &&
        state.tacticsMode &&
        state.canEndTactics &&
        state.canAct,
      'The engine opens the placement phase',
    )
  const cell = battleCells.find(
    (candidate) =>
      candidate.reachable &&
      candidate.kind < 2 &&
      candidate.x === focus.x + neighbourDistance &&
      candidate.y === focus.y,
  )
  assert(cell, 'The next cell is free for the active troop')
  assert.equal(spellTargeting, false)
  const place = page.getByRole('button', { name: words.place })
  await expect(place).toBeDisabled()
  await tapBattleCell(journey, cell)
  await place.tap()
  await engine.until(
    ({ battleUnits }) =>
      battleUnits.some(
        (unit) =>
          unit.stackId === activeStack &&
          unit.x === cell.x &&
          unit.y === cell.y,
      ),
    'The engine moves the troop to the chosen cell',
  )
  assert.equal(engine.current().heroMana, heroMana)
  await page.getByRole('button', { name: words.fight }).tap()
  return engine.until(
    ({ canAct, tacticsMode }) => canAct && !tacticsMode,
    'The battle starts',
  )
}
