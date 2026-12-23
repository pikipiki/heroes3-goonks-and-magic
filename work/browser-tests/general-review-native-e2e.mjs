import assert from 'node:assert/strict'
import {
  action,
  actionsOf,
  castle,
  chooseMore,
  guard,
  hero,
  magician,
  meetGuard,
  startAdventure,
} from './native-battle-steps.mjs'
import { openNativeGame } from './native-game.mjs'
import { bottom, right, steady } from './simulated-engine.mjs'

const phone = { width: 390, height: 740 }
const viewports = [
  { width: 740, height: 320 },
  { width: 1024, height: 768 },
  phone,
]
const changes = {
  goonkTown: castle,
  goonkHero: hero(
    [
      ['archangel', 1],
      ['pikeman', 20],
    ],
    magician,
  ),
  trainingGuard: guard(1),
}
const inTown = ({ mode }) => mode === 'town'

const measure = async (scope) =>
  Promise.all(
    (await scope.getByRole('button').all()).map(async (button) => ({
      label: await button.innerText(),
      box: await button.boundingBox(),
    })),
  )
const apart = (first, second) =>
  right(first) <= second.x + 1 ||
  right(second) <= first.x + 1 ||
  bottom(first) <= second.y + 1 ||
  bottom(second) <= first.y + 1

async function checkControls(game, label, scope, expected) {
  for (const viewport of viewports) {
    await game.page.setViewportSize(viewport)
    for (const name of expected)
      await scope.getByRole('button', { name, exact: true }).waitFor()
    const buttons = await steady(game, () => measure(scope))
    const details = `${label} ${JSON.stringify({ viewport, buttons })}`
    assert(buttons.length >= expected.length, details)
    for (const [index, { box }] of buttons.entries()) {
      assert(box.x >= -1 && box.y >= -1, `Fully on screen: ${details}`)
      assert(right(box) <= viewport.width + 1, `Fully on screen: ${details}`)
      assert(bottom(box) <= viewport.height + 1, `Fully on screen: ${details}`)
      assert(box.width >= 44 && box.height >= 44, `Touchable: ${details}`)
      for (const { box: other } of buttons.slice(index + 1))
        assert(apart(box, other), `Not overlapping: ${details}`)
    }
  }
}

async function openSmith(game) {
  await chooseMore(game.page, 'Ballista')
  return game.reach(
    'The smith',
    ({ dialogKind }) => dialogKind === 'blacksmith',
  )
}

async function checkTownAndSmith(game) {
  const { page } = game
  await action(page, 'Towns').tap()
  await game.reach('The town', inTown)
  const townActions = ['Build', 'Back', 'More actions']
  await checkControls(game, 'Town', actionsOf(page), townActions)
  const smith = page.getByRole('dialog', { name: 'Blacksmith', exact: true })
  const smithActions = ['Buy Ballista', 'Close']
  const buy = smith.getByRole('button', { name: 'Buy Ballista', exact: true })
  const owned = smith.getByText('This hero already owns this war machine.')
  await openSmith(game)
  await checkControls(game, 'Smith', smith, smithActions)
  assert(await buy.isEnabled())
  assert.equal(await owned.count(), 0)
  await game.expectCall([1], () => buy.tap())
  await game.reach('The town', inTown)
  const { blacksmith } = await openSmith(game)
  assert.equal(blacksmith.alreadyOwned, true)
  await owned.waitFor()
  await checkControls(game, 'Owned Ballista', smith, smithActions)
  assert(await buy.isDisabled())
  assert.equal(await smith.getByRole('button', { name: 'Back' }).count(), 0)
  await smith.getByRole('button', { name: 'Close', exact: true }).tap()
  await game.reach('The town', inTown)
  await smith.waitFor({ state: 'hidden' })
  await action(page, 'Back').tap()
  await game.reach('The map', ({ mode }) => mode === 'map')
}

async function checkResult(game) {
  const { page } = game
  await meetGuard(game)
  await game.command(44, 1)
  await game.reach(
    'The result',
    ({ dialogKind }) => dialogKind === 'battle-result',
  )
  const result = page.getByRole('dialog', { name: 'Victory', exact: true })
  await checkControls(game, 'Result', result, ['✓ Confirm'])
  assert.equal(await result.getByRole('button').count(), 1)
  assert.equal(await result.getByRole('heading', { level: 3 }).count(), 2)
  for (const camp of ['Christian', 'Paingpaing'])
    await result.getByRole('heading', { name: camp, level: 3 }).waitFor()
  for (const outcome of ['Victorious', 'Defeated'])
    await result.getByText(outcome, { exact: true }).waitFor()
  await result.getByRole('button').tap()
  await result.waitFor({ state: 'hidden' })
  await game.reach('The map', ({ mode }) => mode === 'map')
}

for (const kind of ['chromium', 'webkit']) {
  const game = await openNativeGame(kind, { viewport: phone, changes })
  try {
    await startAdventure(game)
    await checkTownAndSmith(game)
    await checkResult(game)
    game.finish()
    console.log(
      `PASS ${kind}: town, smith, owned Ballista and result controls in the real engine`,
    )
  } finally {
    await game.close()
  }
}
