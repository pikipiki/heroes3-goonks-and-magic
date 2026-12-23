import assert from 'node:assert/strict'
import {
  assertInside,
  elementReference,
  forEachBrowser,
  openEngineBridge,
  savedLanguage,
  visibleBox,
} from './engine-bridge-fixture.mjs'

const viewports = [
  { width: 320, height: 568 },
  { width: 390, height: 844 },
  { width: 568, height: 320 },
  { width: 844, height: 390 },
  { width: 768, height: 1024 },
  { width: 1024, height: 768 },
  { width: 1180, height: 820 },
]
const [chooseOffer, equipTroop] = [98, 101]
const updates = Array.from({ length: 40 }, (_entry, index) => index)
const effects = ['Vitalité : +15 %', 'Force : +10 %', 'Garde : −20 %']
const offers = Array.from({ length: 21 }, (_entry, index) => {
  const familyId = Math.floor(index / 3)
  return {
    label: `Clan ${familyId}\n${effects[index % 3]}\n3000 or + 3 gemmes`,
    familyId,
    familyName: 'Clan ' + familyId,
    selectable: true,
    selected: index === 0,
  }
})
const banner = {
  id: 777,
  icon: 156,
  name: 'Bannière de garde',
  description: 'Dégâts magiques réduits de 20 %.',
  backpackSlot: 19,
  allowed: true,
}
const troops = ['Bobope', 'Paingpaing', 'Maille Maille'].map((name, slot) => ({
  slot,
  name,
  count: 30,
  attack: 10,
  defense: 8,
  health: 40,
  speed: 8,
  inventory: [banner],
}))
const hero = {
  mode: 'hero',
  troopEquipment: { heroId: 7, heroName: 'Gardien', canAct: true, troops },
}
const markup = `<style>#mobile-viewport{position:fixed;inset:0;container:goonk-viewport/size}#mobile-app{display:block;position:absolute;inset:0;--control-rail:180px}</style><div id="mobile-viewport"><div id="mobile-app"></div></div><script type="module">import{createProgressionChoices}from'/web/progression-choices.mjs';import{createTroopEquipment}from'/web/troop-equipment.mjs';const root=document.querySelector('#mobile-app'),command=(...args)=>reportEngineCall('command',args),choices=createProgressionChoices({root,command}),equipment=createTroopEquipment({root,command});addEventListener('tower',({detail})=>choices.update(detail));addEventListener('troops',({detail})=>equipment.update(detail));addEventListener('inspect-troop',({detail})=>equipment.show(detail));</script>`

const towerState = (selected) => ({
  mode: 'dialog',
  windowToken: 100,
  dialogPresentation: {
    progression: 'tower',
    queryId: 42,
    title: 'Tour d’émeraude',
    visitedObject: 'Tour d’émeraude',
    choices: offers.map((offer, index) => ({
      ...offer,
      selected: index === selected,
    })),
    lines: ['Choisis une famille et une amélioration.'],
  },
})

async function checkReachable(button, size) {
  const message = JSON.stringify(size)
  const box = await visibleBox(button, message)
  assert(box.width >= 44 && box.height >= 44, 'Touch target ' + message)
  assertInside(box, { x: 0, y: 0, ...size }, 'Fixed action ' + message)
  await button.tap({ trial: true })
}

async function checkStable(controls, update, message) {
  const read = async () => {
    const observed = []
    for (const control of controls)
      observed.push([
        await elementReference(control),
        await control.boundingBox(),
      ])
    return observed
  }
  const before = await read()
  for (const round of updates) await update(round)
  assert.deepEqual(await read(), before, message)
}

async function checkTower(page, bridge, size) {
  await bridge.emit('tower', towerState(0))
  const dialog = page.getByRole('dialog', { name: 'Tour d’émeraude' })
  const family = dialog.getByRole('combobox')
  await family.tap()
  await page.getByRole('option', { name: 'Clan 5', exact: true }).tap()
  await bridge.lastCommand([chooseOffer, 15, 42])
  const confirm = dialog.getByRole('button', { name: 'Confirmer l’achat' })
  assert(await confirm.isDisabled(), 'Another family cannot be bought yet')
  await bridge.emit('tower', towerState(15))
  await checkReachable(confirm, size)
  await checkReachable(
    dialog.getByRole('button', { name: 'Repartir sans payer' }),
    size,
  )
  const choices = dialog.getByRole('button', { name: /Vitalité|Force|Garde/ })
  assert.equal(await choices.count(), 3, 'Only the chosen family is offered')
  const last = choices.last()
  await last.scrollIntoViewIfNeeded()
  const box = await visibleBox(last, 'The last improvement can be reached')
  assertInside(box, { x: 0, y: 0, ...size }, 'No sideways overflow')
  await last.tap()
  await bridge.lastCommand([chooseOffer, 17, 42])
  assert(await confirm.isDisabled(), 'A new choice waits for the engine')
  await bridge.emit('tower', towerState(17))
  assert(await confirm.isEnabled(), 'The confirmed choice can be bought')
  await checkStable(
    [choices.first(), last, family],
    (round) => bridge.emit('tower', { ...towerState(17), round }),
    'Forty updates keep the controls and the reading position',
  )
  await bridge.emit('tower', { mode: 'hero' })
  await dialog.waitFor({ state: 'detached' })
}

async function checkEquipment(page, bridge, size) {
  await bridge.emit('troops', hero)
  await bridge.emit('inspect-troop', 0)
  const dialog = page.getByRole('dialog', { name: 'Équipement des troupes' })
  const item = dialog.getByRole('button', { name: /Bannière de garde/ })
  const confirm = dialog.getByRole('button', { name: /^(Valider|Confirmer)/ })
  const back = dialog.getByRole('button', { name: /Retour|Fermer/ })
  await item.tap()
  await checkReachable(confirm, size)
  await checkReachable(back, size)
  await checkStable(
    [item, dialog.getByRole('combobox')],
    (day) => bridge.emit('troops', { ...hero, day }),
    'Forty updates keep the troop controls',
  )
  await confirm.tap()
  await bridge.lastCommand([equipTroop, 7, 0, 19, 777, -1])
  await back.tap()
  await dialog.waitFor({ state: 'detached' })
}

await forEachBrowser(async ({ name, browser }) => {
  const page = await browser.newPage({
    hasTouch: true,
    storageState: savedLanguage('fr'),
  })
  const bridge = await openEngineBridge(page, {
    styles: ['mobile.css', 'h3-theme.css'],
    modules: [],
    markup,
  })
  for (const size of viewports) {
    await page.setViewportSize(size)
    await checkTower(page, bridge, size)
    await checkEquipment(page, bridge, size)
  }
  assert.deepEqual(bridge.errors, [])
  console.log('PASS', name, 'progression and troop equipment on seven sizes')
})
