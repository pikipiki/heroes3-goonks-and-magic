import assert from 'node:assert/strict'
import { rm } from 'node:fs/promises'
import { fitNativeBattle } from '../../generated/web/battle-scene.mjs'
import {
  battle,
  battleCells,
  readReference,
} from './battle-controls-fixture.mjs'
import {
  focusedElement,
  forEachBrowser,
  openEngineBridge,
  savedLanguage,
  visibleBox,
} from './engine-bridge-fixture.mjs'

const baseline = process.env.BATTLE_COMPARE_REF || '6514aa10'
const sizes = [
  { width: 320, height: 568 },
  { width: 360, height: 659 },
  { width: 430, height: 932 },
  { width: 716, height: 279 },
  { width: 568, height: 320 },
]
const commandGuardMs = 650
const magicGuardMs = 2050
const markup = `<script>addEventListener("inspect",()=>{const box=part=>{const node=document.querySelector(part);if(!node)return null;const {x,y,width,height}=node.getBoundingClientRect();return{x,y,width,height};};reportEngineCall("layout",[{scene:box(".mobile-play"),header:box(".mobile-top"),nav:box(".mobile-nav"),canvas:box("#battle-strategic-scene"),iconButton:document.querySelector("[data-ui=battle-auto]")?.classList.contains("MuiIconButton-root")}]);});</script>`

async function openBattle(browser, { language, size, overrides }) {
  const storageState = savedLanguage(language)
  storageState.origins[0].localStorage.push({
    name: 'heroes-goonk.default-battle-view',
    value: 'classic',
  })
  const page = await browser.newPage({
    viewport: size,
    hasTouch: true,
    storageState,
  })
  await page.clock.install()
  const bridge = await openEngineBridge(page, { markup, overrides })
  await bridge.replace(battle)
  await bridge.settle()
  const navigation = page.getByRole('navigation')
  const team = page.getByRole('group', {
    name: /^(Commandes de l’équipe|Army controls)$/,
  })
  const more = /^(Autres actions|More actions)$/
  return {
    page,
    bridge,
    navigation,
    team,
    moreActions: navigation.getByRole('button', { name: more }),
    teamActions: team.getByRole('button', { name: more }),
    auto: team.getByRole('button', { name: /autocombat|auto.?combat/i }),
    defend: navigation.getByRole('button', { name: /(Défendre|Defend)$/ }),
    send: (patch) => bridge.replace({ ...battle, ...patch }),
    layout: async () => {
      await bridge.emit('inspect')
      return bridge.recorded('layout').at(-1)[0]
    },
  }
}

async function openMenu(page, trigger) {
  const open = page.getByRole('button', { expanded: true, includeHidden: true })
  const label = (await trigger.innerText()).trim()
  assert.equal(await open.count(), 0)
  const menu = page.getByRole('menu')
  await menu.waitFor({ state: 'hidden' })
  await trigger.tap()
  await menu.waitFor()
  assert.equal(
    (await open.innerText()).trim(),
    label,
    'The trigger is expanded',
  )
  return menu
}

async function command({ bridge }, control, code) {
  const before = bridge.commands(code).length
  await control.tap()
  await bridge.settle()
  const sent = bridge.commands(code).slice(before)
  assert.equal(sent.length, 1, `Command ${code} fires once`)
  return sent[0]
}

async function assertTouchable(control, size) {
  const box = await visibleBox(control, 'Control is shown')
  const message = JSON.stringify({ size, box })
  assert(box.width >= 47.9 && box.height >= 47.9, message)
  assert(
    box.x >= -1 &&
      box.y >= -1 &&
      box.right <= size.width + 1 &&
      box.bottom <= size.height + 1,
    message,
  )
  if (await control.isEnabled()) await control.click({ trial: true })
}

async function checkControls(scene, size, reference) {
  const { page, navigation, team, defend } = scene
  const { scene: field, header, nav, iconButton } = await scene.layout()
  assert.equal(header.height, 56)
  assert.equal(nav.height, 56)
  const actions = navigation.getByRole('button')
  assert.equal(await actions.count(), 3)
  assert(await defend.isVisible(), 'Defend is a primary action')
  assert.equal(
    await navigation.getByRole('button', { name: /Magie|Magic/ }).count(),
    0,
    'Magic is in More',
  )
  assert.equal(await team.getByRole('button').count(), 2)
  assert(iconButton, 'Auto uses the library icon button')
  const controls = [
    page.getByRole('button', { name: /^(Menu du jeu|Game menu)$/ }),
    page.getByRole('button', {
      name: /^(Changer la vue du combat|Change battle view)$/,
    }),
    page.getByRole('button', { name: /Gnoll$/ }),
    ...(await team.getByRole('button').all()),
    ...(await actions.all()),
  ]
  for (const control of controls) await assertTouchable(control, size)
  if (size.width < size.height) {
    assert(
      field.height >= reference.height + 50,
      `Portrait gains height ${JSON.stringify({ reference, field })}`,
    )
    assert.equal(field.y, 56)
  } else {
    assert.equal(field.y, 0)
    assert(field.height >= size.height - 1)
  }
  await page.getByText(/× ?12/).first().waitFor()
}

async function checkField(scene) {
  const { page, bridge, layout, send, moreActions } = scene
  const { canvas } = await layout()
  const fit = fitNativeBattle(canvas.width, canvas.height, null, 'whole')
  const tapCell = async () => {
    await page.touchscreen.tap(
      canvas.x + fit.dx + 234 * fit.scale,
      canvas.y + fit.dy + 280 * fit.scale,
    )
    await bridge.settle()
  }
  const moves = (kind) =>
    bridge.commands(14).filter(([, action]) => action === kind).length
  const before = bridge.commands(14).length
  await tapCell()
  assert.equal(bridge.commands(14).length, before, 'First tap only previews')
  await tapCell()
  assert.equal(moves(4), 1, 'Second movement tap confirms once')
  await page.clock.runFor(commandGuardMs)
  await send({ spellTargeting: true, selectedSpell: 'Magic Arrow' })
  const menu = await openMenu(page, moreActions)
  const cancel = menu.getByRole('menuitem').first()
  const label = (await cancel.innerText()).trim()
  const [, action] = await command(scene, cancel, 14)
  assert.equal(action, 2, 'Magic cancels the selected spell')
  const pending = page.getByRole('menuitem', { includeHidden: true })
  assert(await pending.filter({ hasText: label }).isDisabled())
  await send({ spellTargeting: false })
  await send({
    spellTargeting: true,
    battleCells: battleCells.map((cell) => ({ ...cell, spellTarget: true })),
  })
  await tapCell()
  assert.equal(moves(3), 1, 'Spell target casts once')
  await send({ spellTargeting: false })
  await page.clock.runFor(commandGuardMs)
}

async function checkActions(scene, size) {
  const { page, bridge, send, moreActions, navigation, defend } = scene
  const waitName = /^(Attendre|Wait)$/
  const waited = /^(Déjà attendu|Already waited)$/
  let menu = await openMenu(page, moreActions)
  await command(scene, menu.getByRole('menuitem', { name: waitName }), 12)
  await send({ canWait: false })
  menu = await openMenu(page, moreActions)
  assert(await menu.getByRole('menuitem', { name: waited }).isDisabled())
  await page.keyboard.press('Escape')
  await menu.waitFor({ state: 'hidden' })
  assert.match(
    await focusedElement(navigation),
    /button "(Autres actions|More actions)"/,
  )
  const trigger = await moreActions.ariaSnapshot({ mode: 'ai' })
  for (let update = 0; update < 3; update += 1) await send({ canWait: false })
  assert.equal(await moreActions.count(), 1)
  assert.equal(
    await moreActions.ariaSnapshot({ mode: 'ai' }),
    trigger,
    'Repeated native snapshots preserve the More trigger',
  )
  await command(scene, defend, 13)
  menu = await openMenu(page, moreActions)
  await menu.getByRole('menuitem', { name: /^(Targets|Cibles)$/ }).tap()
  const enemies = page.getByRole('button', { name: /^(Enemies|Adversaires)$/ })
  await enemies.waitFor()
  const confirm = navigation.getByRole('group').getByRole('button').first()
  const box = await visibleBox(confirm, 'Target confirmation')
  assert(
    box.height >= 47.9 && box.x >= 0 && box.right <= size.width + 1,
    `The confirmation keeps its touch area ${JSON.stringify(box)}`,
  )
  await confirm.tap()
  await enemies.waitFor({ state: 'detached' })
  assert.deepEqual(bridge.errors, [])
}

async function checkTeam(scene) {
  const { page, send, auto, teamActions, moreActions, navigation } = scene
  let menu = await openMenu(page, teamActions)
  await command(scene, menu.getByRole('menuitem').first(), 38)
  await command(scene, auto, 44)
  assert.equal(await auto.getAttribute('aria-busy'), 'true')
  assert(await auto.isDisabled())
  await send({ autoCombat: true })
  assert.equal(await auto.getAttribute('aria-pressed'), 'true')
  assert.equal(await auto.getAttribute('aria-busy'), 'false')
  await command(scene, auto, 44)
  await send({ autoCombat: false })
  menu = await openMenu(page, moreActions)
  await command(
    scene,
    menu.getByRole('menuitem', { name: /^(Magie|Magic)$/ }),
    14,
  )
  await page.clock.runFor(magicGuardMs)
  await send({ tacticsMode: true, round: 0, canEndTactics: true })
  assert.equal(await navigation.getByRole('button').count(), 3)
  const finish = navigation.getByRole('button', { name: /(Combattre|Fight)$/ })
  await command(scene, finish, 35)
}

const { folder, overrides } = await readReference(baseline)
try {
  await forEachBrowser(async ({ name, browser }) => {
    for (const language of ['fr', 'en'])
      for (const size of sizes) {
        const old = await openBattle(browser, { language, size, overrides })
        const { scene: reference } = await old.layout()
        await old.page.close()
        const scene = await openBattle(browser, { language, size })
        await checkControls(scene, size, reference)
        if (size.width === 320) await checkField(scene)
        await checkActions(scene, size)
        await checkTeam(scene)
        assert.deepEqual(scene.bridge.errors, [])
        await scene.page.close()
      }
    console.log('PASS', name, 'compact battle controls, FR/EN, five viewports')
  })
} finally {
  await rm(folder, { recursive: true, force: true })
}
