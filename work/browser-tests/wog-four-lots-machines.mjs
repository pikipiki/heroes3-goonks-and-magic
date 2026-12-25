import assert from 'node:assert/strict'
import { selectHeroTab } from './native-ui-actions.mjs'
import { finishBattle } from './wog-four-lots-turns.mjs'

const ammoCart = 5
const firstAidTent = 6
const victoryTypes = [
  ['Une victoire éclatante.', 'normal'],
  ["L'ennemi a fuit !", 'escape'],
  ["L'ennemi s'est rendu !", 'surrender'],
]

function health(unit) {
  return (unit.count - 1) * unit.maximumHealth + unit.currentHealth
}

async function verifyPiercingShot(page, command) {
  const ready = await page.waitForFunction(
    () =>
      goonkMobileState.canAct &&
      goonkMobileState.activeUnit?.key === 'core:marksman',
  )
  await ready.dispose()
  const snapshot = () =>
    page.evaluate(() => ({
      units: goonkMobileState.battleUnits,
      active: goonkMobileState.activeStack,
    }))
  const before = await snapshot()
  const marksman = before.units.find(({ stackId }) => stackId === before.active)
  const primary = before.units.find(
    ({ enemy, occupied }) => enemy && occupied.includes(100),
  )
  const behind = before.units.find(
    ({ enemy, occupied }) => enemy && occupied.includes(83),
  )
  assert.equal(marksman?.occupied[0], 137)
  assert.equal(primary?.key, 'core:pikeman')
  assert.equal(behind?.key, 'core:pikeman')
  assert.ok(primary.canShootAt)
  await command(page, 14, 4, 100)
  const injured = await page.waitForFunction(
    ({ targetId, originalHealth }) => {
      const unit = goonkMobileState.battleUnits?.find(
        ({ stackId }) => stackId === targetId,
      )
      if (!unit) return false
      return (
        (unit.count - 1) * unit.maximumHealth + unit.currentHealth <
        originalHealth
      )
    },
    { targetId: primary.stackId, originalHealth: health(primary) },
  )
  await injured.dispose()
  const after = await snapshot()
  const wounded = after.units.find(({ stackId }) => stackId === behind.stackId)
  assert.ok(wounded)
  const base = marksman.count * 4
  const attackGap = marksman.attack - behind.defense
  const extra = Math.max(
    0,
    Math.min(base * 3, Math.floor(base / 20) + attackGap),
  )
  const penalty = Math.max(0, Math.min(100, Math.trunc((-attackGap * 5) / 2)))
  const expected = Math.max(
    1,
    Math.floor(((base + extra) * (100 - penalty)) / 200),
  )
  assert.equal(health(behind) - health(wounded), expected)
}

function machineTypes(page) {
  return page.evaluate(() =>
    goonkMobileState.heroWindow.warMachines
      .map(({ discard }) => discard)
      .sort(),
  )
}

function reportCaptureBattleResult(result) {
  const { description, won, sides = [] } = result
  const type = victoryTypes.find(([label]) => description?.startsWith(label))
  const losses = sides.map(({ name, winner, losses = [] }) => ({
    name,
    winner,
    losses: losses.map(({ id: creatureId, name, count }) => ({
      id: creatureId,
      name,
      count,
    })),
  }))
  console.log(
    'WAR_MACHINE_CAPTURE result',
    JSON.stringify({ type: type?.[1] ?? 'unknown', description, won, losses }),
  )
}

export async function verifyMachineCapture(page, command, mapTile) {
  assert.deepEqual(await machineTypes(page), [ammoCart])
  await command(page, 63)
  await page.waitForFunction(
    () => goonkMobileState.mode === 'map' && goonkMobileState.turn,
  )
  await command(page, 6)
  await mapTile(page, 16, 15, 1)
  await page.waitForFunction(() => goonkMobileState.hasPath)
  await command(page, 2)
  await page.waitForFunction(() => goonkMobileState.mode === 'battle')
  await command(page, 15)
  await verifyPiercingShot(page, command)
  const beforeCombat = await page.waitForFunction(() => {
    const { battleUnits, canAutoCombat } = goonkMobileState
    return canAutoCombat ? (battleUnits ?? []) : false
  })
  const units = await beforeCombat.jsonValue()
  await beforeCombat.dispose()
  const enemies = units.filter(({ enemy }) => enemy)
  const enemyUnits = enemies.map(
    ({
      key,
      stackId,
      count,
      armySlot,
      currentHealth,
      maximumHealth,
      occupied,
    }) => ({
      key,
      stackId,
      count,
      armySlot,
      currentHealth,
      maximumHealth,
      occupied,
    }),
  )
  console.log('WAR_MACHINE_CAPTURE before-auto', JSON.stringify(enemyUnits))
  await command(page, 44, 1)
  await finishBattle(
    page,
    command,
    'banni de ces terres',
    reportCaptureBattleResult,
  )
  await command(page, 55)
  await page.waitForFunction(() => goonkMobileState.mode === 'hero')
  assert.deepEqual(await machineTypes(page), [ammoCart, firstAidTent])
  await selectHeroTab(page, 'war-machines')
  await page
    .locator(
      `[data-war-machine="${firstAidTent}"][data-war-machine-active="2"]`,
    )
    .tap()
  const dialog = page.locator('.dialog-presentation:visible')
  await dialog
    .getByText('Détruire cette machine de guerre ?')
    .waitFor({ state: 'visible' })
  await dialog.locator('[data-dialog-confirm]').tap()
  await page.waitForFunction(() => goonkMobileState.mode === 'hero')
  await page.waitForFunction(
    (machine) =>
      !goonkMobileState.heroWindow.warMachines.some(
        ({ discard }) => discard === machine,
      ),
    firstAidTent,
  )
  assert.deepEqual(await machineTypes(page), [ammoCart])
}
