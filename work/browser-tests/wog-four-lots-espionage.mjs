import assert from 'node:assert/strict'
import { selectHeroTab } from './native-ui-actions.mjs'
import { readCompletedNativeSave } from './native-save-completed.mjs'
import {
  nativeJsonField,
  nativeJsonSubtree,
} from './native-save-json-proof.mjs'
import {
  advanceDay,
  expectDialog,
  mapTile,
  waitForMap,
} from './wog-four-lots-turns.mjs'

async function openOrders(page, command) {
  await page.waitForFunction(() =>
    ['map', 'hero'].includes(goonkMobileState.mode),
  )
  const mode = await page.evaluate(() => goonkMobileState.mode)
  if (mode === 'map') {
    await command(page, 55)
    await page.waitForFunction(() => goonkMobileState.mode === 'hero')
  }
  const orders = page.locator('[data-hero-espionage]')
  if (!(await orders.isVisible())) await selectHeroTab(page, 'skills')
  await orders.tap()
}

function confirm(dialog) {
  return dialog.locator('[data-dialog-confirm]').tap()
}

async function choose(page, pattern, index) {
  const dialog = await expectDialog(page, pattern)
  await dialog.locator(`[data-dialog-choice="${index}"]`).tap()
  await confirm(dialog)
}

async function returnToMap(page, command) {
  await page.waitForFunction(() => goonkMobileState.mode === 'hero')
  await command(page, 63)
  await waitForMap(page)
}

async function trainSpy(page, command) {
  await openOrders(page, command)
  await confirm(await expectDialog(page, /will train a spy/))
  await returnToMap(page, command)
  await command(page, 6)
  await mapTile(page, 13, 12, 1)
  await page.waitForFunction(() => goonkMobileState.hasPath)
  await command(page, 2)
  await confirm(await expectDialog(page, /1[ ,\u00a0\u202f]?000/))
  await choose(page, /Level up/i, 0)
  await waitForMap(page)
}

async function report(page, command) {
  await openOrders(page, command)
  await choose(page, /Get a status report/, 1)
  await expectDialog(page, /Intelligence report for Watchkeep/)
  const labels = new Set()
  let awaitingSpells = false
  for (let count = 0; count < 10; ++count) {
    const snapshot = await page.waitForFunction((morePages) => {
      const state = goonkMobileState
      if (state.mode === 'map' && state.turn) return { finished: true }
      if (state.mode === 'hero' && !morePages) return { closeHero: true }
      return (
        state.dialogPresentation && {
          token: state.windowToken,
          text: state.dialogPresentation.lines?.join('\n') ?? '',
          choices: state.dialogPresentation.choices ?? [],
        }
      )
    }, awaitingSpells)
    const result = await snapshot.jsonValue()
    await snapshot.dispose()
    if (result.finished) return [...labels]
    if (result.closeHero) {
      await command(page, 63)
      await page.waitForFunction(() => goonkMobileState.mode !== 'hero')
      continue
    }
    assert.match(result.text, /Intelligence report for Watchkeep/)
    for (const label of result.text.split('\n').slice(1)) labels.add(label)
    for (const { label } of result.choices) labels.add(label)
    awaitingSpells =
      result.text.includes('Mage Guild') &&
      result.choices.length === 8 &&
      result.choices.every(({ label }) => /^\d/.test(label))
    await confirm(page.locator('.dialog-presentation:visible'))
    await page.waitForFunction(({ token, text, choices }) => {
      const { windowToken, dialogPresentation } = goonkMobileState
      return (
        windowToken !== token ||
        dialogPresentation?.lines?.join('\n') !== text ||
        dialogPresentation.choices?.map(({ label }) => label).join('\n') !==
          choices.map(({ label }) => label).join('\n')
      )
    }, result)
  }
  throw new Error('Spy report notices did not settle')
}

async function placeAndWithdrawCounterspy(page, command) {
  await openOrders(page, command)
  await choose(page, /Protect a town/, 1)
  await choose(page, /Choose which town to protect/, 0)
  await confirm(await expectDialog(page, /counterspy will arrive tomorrow/))
  await openOrders(page, command)
  await confirm(await expectDialog(page, /Days until arrival: 1/))
  await returnToMap(page, command)
  await advanceDay(page, command, 2)
  await openOrders(page, command)
  await choose(page, /Withdraw the spy/, 0)
  await confirm(await expectDialog(page, /Withdraw your counterspy/))
  await returnToMap(page, command)
}

async function infiltrate(page, command) {
  await openOrders(page, command)
  await choose(page, /Infiltrate a town/, 0)
  await choose(page, /Watchkeep/, 0)
  await confirm(await expectDialog(page, /reach the town in three days/))
  await openOrders(page, command)
  await confirm(await expectDialog(page, /Days until arrival: 3/))
  await returnToMap(page, command)
  for (const day of [3, 4, 5]) await advanceDay(page, command, day)
}

async function stealGold(page, command) {
  const gold = () => page.evaluate(() => goonkMobileState.resources[6])
  const initial = await gold()
  await openOrders(page, command)
  await choose(page, /Steal resources/, 2)
  await choose(page, /Gold/, 6)
  await confirm(await expectDialog(page, /The spy stole these resources/))
  await returnToMap(page, command)
  assert.ok((await gold()) > initial)
}

async function sabotage(page, command) {
  for (const day of [6, 7, 8, 9]) {
    await advanceDay(page, command, day)
    const buildingsBefore = await report(page, command)
    await openOrders(page, command)
    await choose(page, /Sabotage a building/, 4)
    const dialog = await expectDialog(
      page,
      /demolished this building|without completing the mission|discovered and lost/,
    )
    const result = await page.evaluate(
      () => goonkMobileState.dialogPresentation,
    )
    await confirm(dialog)
    await returnToMap(page, command)
    const message = result.lines.join(' ')
    assert.doesNotMatch(message, /discovered and lost/)
    if (!/demolished/.test(message)) continue
    const ruined = message.split('\n').at(-1).trim()
    assert.ok(
      buildingsBefore.includes(ruined),
      `Expected building before sabotage: ${ruined}`,
    )
    assert.ok(!(await report(page, command)).includes(ruined))
    return
  }
  throw new Error('Spy did not demolish a building within four daily attempts')
}

export async function verifyEspionage(page, command) {
  await trainSpy(page, command)
  await placeAndWithdrawCounterspy(page, command)
  await infiltrate(page, command)
  assert.ok((await report(page, command)).length > 2)
  await stealGold(page, command)
  await sabotage(page, command)
  const save = await readCompletedNativeSave(page, (...args) =>
    command(page, ...args),
  )
  const { node } = nativeJsonSubtree(save, 'espionage')
  assert.equal(node.value.length, 1)
  const spy = node.value[0].node
  assert.equal(nativeJsonField(spy, 'assignment').value, 2)
  assert.equal(nativeJsonField(spy, 'departed').value, 2)
  assert.equal(nativeJsonField(spy, 'rank').value, 2)
}
