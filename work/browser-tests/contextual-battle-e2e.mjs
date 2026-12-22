import assert from 'node:assert/strict'
import {
  action,
  actionsOf,
  castle,
  chooseMore,
  endTurn,
  guard,
  hero,
  magician,
  meetGuard,
  myTurn,
  reachCommander,
  startAdventure,
} from './native-battle-steps.mjs'
import { openNativeGame } from './native-game.mjs'
import { bottom, right, steady } from './simulated-engine.mjs'

const portrait = { width: 390, height: 844 }
const landscape = { width: 844, height: 390 }
const changes = {
  goonkTown: castle,
  goonkHero: hero(
    [
      ['archangel', 1],
      ['pikeman', 20],
    ],
    magician,
  ),
  trainingGuard: guard(50),
}
const numbered = (kind, index) => new RegExp(`^${kind} · ${index + 1}\\. `, 'u')
const labelOf = (state, unit) =>
  state.battleCells.find((cell) => cell.x === unit.x && cell.y === unit.y)
    ?.actionLabel || ''

async function checkLayout(game, viewport) {
  const { page } = game
  await page.setViewportSize(viewport)
  const buttons = actionsOf(page).getByRole('button')
  const boxes = await steady(game, async () =>
    Promise.all((await buttons.all()).map((button) => button.boundingBox())),
  )
  const details = JSON.stringify({ viewport, boxes })
  assert.equal(boxes.length, 3, `Move, Defend and More ${details}`)
  for (const [index, box] of boxes.entries()) {
    assert(box.width >= 44 && box.height >= 44, `Touchable ${details}`)
    assert(Math.abs(box.y - boxes[0].y) < 2, `One row ${details}`)
    assert(
      right(box) <= viewport.width + 1 && bottom(box) <= viewport.height + 1,
      `On screen ${details}`,
    )
    if (index) assert(box.x >= right(boxes[index - 1]), `Apart ${details}`)
  }
  await action(page, 'More actions').tap()
  for (const name of ['Magic', 'Targets', 'Wait', 'Inspect'])
    await page.getByRole('menuitem', { name, exact: true }).waitFor()
  assert.equal(await page.getByRole('menuitem').count(), 4)
  await page.keyboard.press('Escape')
  await page.getByRole('menu').waitFor({ state: 'hidden' })
}

async function openSide(page, side) {
  await chooseMore(page, 'Targets')
  await action(page, side).tap()
  await actionsOf(page)
    .getByRole('button', { name: side, exact: true, pressed: true })
    .waitFor()
}

async function selectTarget(page, index, hint = '') {
  await action(page, 'Choose target').tap()
  const entry = page.getByRole('menuitem', {
    name: new RegExp(`^${index + 1}\\. .*${hint}`, 'u'),
  })
  await entry.waitFor()
  const total = await page.getByRole('menuitem').count()
  await entry.tap()
  return total
}

async function checkEnemies(game) {
  const { page } = game
  const state = game.state()
  const enemies = state.battleUnits.filter(({ enemy }) => enemy)
  assert(enemies.length > 1, 'Several enemies to choose from')
  for (const [index, unit] of enemies.entries()) {
    assert.equal(labelOf(state, unit), 'Attack', 'The Archangel reaches all')
    await openSide(page, 'Enemies')
    assert.equal(await selectTarget(page, index), enemies.length)
    const card = actionsOf(page).getByRole('button', {
      name: numbered('Attack', index),
    })
    await card.getByText(`× ${unit.count}`).waitFor()
    await page
      .getByRole('main')
      .getByText(/^(?:Shot|Attack) · /u)
      .waitFor()
    await action(page, 'Back').tap()
    assert(await action(page, 'Attack').isEnabled())
  }
}

async function checkAllies(game) {
  const { page } = game
  const state = game.state()
  const allies = state.battleUnits.filter(({ enemy }) => !enemy)
  assert.equal(allies.length, 3)
  assert.equal(state.creatureSpellName, 'Resurrection')
  for (const [index, unit] of allies.entries()) {
    assert.equal(labelOf(state, unit), '', 'Nobody to resurrect')
    await openSide(page, 'Allies')
    assert.equal(await selectTarget(page, index), allies.length)
    await actionsOf(page)
      .getByRole('button', { name: numbered('Target', index) })
      .tap()
    await action(page, 'Cast Resurrection').waitFor()
    assert(await action(page, 'Cast Resurrection').isDisabled())
  }
}

async function aimMagicArrow(game) {
  const { page } = game
  await chooseMore(page, 'Magic')
  const book = page.getByRole('dialog', { name: 'Spellbook', exact: true })
  await book.getByRole('button', { name: /^Magic Arrow/u }).tap()
  await book.getByRole('button', { name: /^Choose target/u }).tap()
  return myTurn(game, ({ spellTargeting }) => spellTargeting)
}

async function checkMagic(game) {
  const { page } = game
  const leave = [
    () => chooseMore(page, 'Magic'),
    () => action(page, 'Cancel spell').tap(),
  ]
  for (const cancel of leave) {
    const { heroMana, activeStack } = await aimMagicArrow(game)
    await cancel()
    const after = await myTurn(game, ({ spellTargeting }) => !spellTargeting)
    assert.equal(after.heroMana, heroMana, 'Leaving a spell costs no mana')
    assert.equal(after.activeStack, activeStack, 'Leaving keeps the turn')
    await action(page, 'Cancel spell').waitFor({ state: 'hidden' })
  }
}

async function checkAttackAndCure(game) {
  const { page } = game
  const { activeStack, battleUnits } = game.state()
  const [enemy] = battleUnits.filter((unit) => unit.enemy)
  await openSide(page, 'Enemies')
  await selectTarget(page, 0)
  const attacked = await endTurn(game, () =>
    actionsOf(page)
      .getByRole('button', { name: numbered('Attack', 0) })
      .tap(),
  )
  const struck = attacked.battleUnits.find(
    ({ stackId }) => stackId === enemy.stackId,
  )
  assert(
    !struck || struck.count < enemy.count,
    `The attack hurts its target ${JSON.stringify({ enemy, struck })}`,
  )
  const state = await reachCommander(game, attacked)
  const allies = state.battleUnits.filter((unit) => !unit.enemy)
  const wounded = allies.findIndex(({ stackId }) => stackId === activeStack)
  assert.equal(labelOf(state, allies[wounded]), 'Cast Cure')
  await openSide(page, 'Allies')
  await selectTarget(page, wounded, 'Heal / Buff')
  const healed = await endTurn(game, () =>
    actionsOf(page)
      .getByRole('button', { name: numbered('Target', wounded) })
      .tap(),
  )
  const castsOf = ({ battleUnits: units }) =>
    units.find(({ stackId }) => stackId === state.activeStack).remainingCasts
  assert(castsOf(healed) < castsOf(state), 'Cure spends one cast')
}

for (const kind of ['chromium', 'webkit']) {
  const game = await openNativeGame(kind, { viewport: portrait, changes })
  try {
    await startAdventure(game)
    await meetGuard(game)
    for (const viewport of [landscape, portrait])
      await checkLayout(game, viewport)
    await checkEnemies(game)
    await checkAllies(game)
    await checkMagic(game)
    await checkAttackAndCure(game)
    game.finish()
    console.log(
      `PASS ${kind}: layouts, targets, spell cancellation, attack and Cure in the real engine`,
    )
  } finally {
    await game.close()
  }
}
