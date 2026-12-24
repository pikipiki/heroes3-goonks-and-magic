import assert from 'node:assert/strict'
import { expect } from '../../tests/quality/node_modules/playwright/test.mjs'
import { battleCells } from './battle-controls-fixture.mjs'
import { boxesOverlap } from './engine-bridge-fixture.mjs'
import {
  boxOf,
  boxesOf,
  centre,
  eachLanguage,
  expectOnScreen,
  resize,
  sendsOnce,
  settled,
  show,
} from './shell-journey.mjs'

const viewports = [
  { width: 390, height: 844 },
  { width: 320, height: 568 },
  { width: 568, height: 320 },
  { width: 844, height: 390 },
  { width: 390, height: 844 },
]
const autoCommand = 44
const touchTarget = 47.9
const active = {
  stackId: 1,
  id: 1,
  name: 'Bobope',
  count: 4,
  x: 102,
  y: 490,
  occupied: [154],
  enemy: false,
}
const battle = {
  mode: 'battle',
  round: 1,
  canAct: true,
  canRetreat: true,
  canAutoCombat: true,
  activeStack: 1,
  activeUnit: { id: 1, name: 'Bobope', count: 4 },
  focus: { x: 102, y: 490 },
  battleUnits: [active],
  battleCells,
}
const wording = {
  fr: {
    more: 'Autres actions',
    team: ['Retraite'],
    actions: ['Cibles', 'Attendre'],
    defend: /Défendre$/,
  },
  en: {
    more: 'More actions',
    team: ['Retreat'],
    actions: ['Targets', 'Wait'],
    defend: /Defend$/,
  },
}

const controlsOf = (page) => ({
  view: page.getByRole('button', {
    name: /^(Changer la vue du combat|Change battle view)$/,
  }),
  auto: page.getByRole('button', { name: /auto.?combat$/i }),
  team: page.getByRole('group', {
    name: /^(Commandes de l’équipe|Army controls)$/,
  }),
  navigation: page.getByRole('navigation'),
})
const lateClickScript = `<script>addEventListener('late-click',({detail})=>
  document.activeElement.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true,detail}))
)</script>`
const lateClick = 1
const assistiveClick = 0

async function clickAfterTouch(bridge, control, kind = lateClick) {
  await control.focus()
  await bridge.emit('late-click', kind)
  await bridge.settle()
}

const autoCount = (bridge) => bridge.commands(autoCommand).length

async function checkLateClicks({ page, bridge }) {
  const { view, auto } = controlsOf(page)
  await view.tap()
  await clickAfterTouch(bridge, auto)
  assert.equal(autoCount(bridge), 0, 'A view touch never starts auto combat')
  const shownView = await view.innerText()
  await sendsOnce(bridge, autoCommand, () => auto.tap())
  await clickAfterTouch(bridge, view)
  await expect(view, 'An auto touch keeps the view').toHaveText(shownView)
  await bridge.patch({ autoCombat: true })
  await sendsOnce(bridge, autoCommand, () =>
    clickAfterTouch(bridge, auto, assistiveClick),
  )
  await bridge.patch({ autoCombat: false })
  const [from, target] = (await boxesOf([view, auto])).map(centre)
  const before = autoCount(bridge)
  await page.mouse.move(from.left, from.top)
  await page.mouse.down()
  await page.mouse.move(target.left, target.top)
  await page.mouse.up()
  await bridge.settle()
  assert.equal(autoCount(bridge), before, 'Sliding between buttons cancels')
  await expect(view).toHaveText(shownView)
}

async function checkMenu(page, trigger, names, viewport, place) {
  await trigger.tap()
  const items = page.getByRole('menuitem')
  await expect(items.first(), place).toBeVisible()
  for (const name of names) {
    const item = items.filter({ hasText: name })
    await expect(item, `${place} ${name}`).toHaveCount(1)
    await settled(async () => {
      const box = await boxOf(item)
      expect(Math.min(box.width, box.height)).toBeGreaterThan(touchTarget)
      expectOnScreen(box, viewport, place)
    }, `${place} ${name}`)
    await item.click({ trial: true })
  }
  await page.keyboard.press('Escape')
  await expect(items, place).toHaveCount(0)
}

async function checkTargets(scene, viewport, place) {
  const { page, bridge, language } = scene
  const words = wording[language]
  const { view, auto, team, navigation } = controlsOf(page)
  const teamMenu = team.getByRole('button', { name: words.more })
  const actionMenu = navigation.getByRole('button', { name: words.more })
  const defend = navigation.getByRole('button', { name: words.defend })
  const direct = [view, auto, teamMenu, actionMenu, defend]
  await settled(async () => {
    const boxes = await boxesOf(direct)
    for (const [index, box] of boxes.entries()) {
      expect(Math.min(box.width, box.height)).toBeGreaterThan(touchTarget)
      expectOnScreen(box, viewport, `${place} control ${index}`)
      for (const other of boxes.slice(index + 1))
        expect(boxesOverlap(box, other), place).toBe(false)
    }
    const shell = await boxOf(page.getByRole('region').first())
    expect(shell.width, place).toBeLessThanOrEqual(viewport.width + 1)
    expect(shell.height, place).toBeLessThanOrEqual(viewport.height + 1)
  }, place)
  for (const control of direct) await control.click({ trial: true })
  await checkMenu(page, teamMenu, words.team, viewport, place)
  await checkMenu(page, actionMenu, words.actions, viewport, place)
  const before = autoCount(bridge)
  await view.tap()
  const shownView = await view.innerText()
  await clickAfterTouch(bridge, auto)
  assert.equal(autoCount(bridge), before, `${place}: a view touch stays there`)
  await expect(view, place).toHaveText(shownView)
}

async function checkKeyboard({ page, bridge }) {
  const { view } = controlsOf(page)
  const before = autoCount(bridge)
  const shownView = await view.innerText()
  await view.focus()
  await page.keyboard.press('Enter')
  await expect(view, 'The keyboard changes the view').not.toHaveText(shownView)
  assert.equal(autoCount(bridge), before)
}

async function checkPendingAuto({ page, bridge }) {
  const { auto } = controlsOf(page)
  await bridge.patch({ autoCombat: false, canAutoCombat: true, canAct: true })
  const before = autoCount(bridge)
  await auto.tap()
  await bridge.patch({ canAutoCombat: false })
  await expect(auto).toHaveAttribute('aria-busy', 'true')
  await expect(auto).toBeDisabled()
  await page.clock.runFor(600)
  await bridge.settle()
  assert.equal(autoCount(bridge), before + 1, 'A busy engine gets no retry')
  await bridge.patch({ canAutoCombat: true })
  await expect
    .poll(() => autoCount(bridge), 'The press is sent again')
    .toBeGreaterThanOrEqual(before + 2)
  await bridge.patch({ autoCombat: true })
  await expect(auto).toHaveAttribute('aria-busy', 'false')
  await expect(auto).toBeEnabled()
}

async function checkFloor({ bridge }) {
  await bridge.emit('paint-floor')
  await bridge.settle()
  const [{ changed, gold }] = bridge.recorded('floor').at(-1)
  assert.equal(changed, 0, 'The grid never covers a body')
  assert(gold > 0, 'The free cell keeps its grid')
}

const modules = [
  '/web/mobile.mjs',
  '/web/game-menu.mjs',
  '/fixtures/battle-press-probe.mjs',
]
await eachLanguage(
  async (scene) => {
    await scene.page.clock.install()
    await scene.page.setViewportSize(viewports[0])
    await show(scene, battle)
    await checkLateClicks(scene)
    for (const viewport of viewports) {
      await resize(scene, viewport)
      const place = `${scene.place} ${viewport.width}x${viewport.height}`
      await checkTargets(scene, viewport, place)
    }
    await checkKeyboard(scene)
    await checkPendingAuto(scene)
    await checkFloor(scene)
    console.log(`PASS ${scene.place}: battle presses, targets and grid`)
  },
  { modules, markup: lateClickScript },
)
