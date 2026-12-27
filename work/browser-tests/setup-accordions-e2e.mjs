import { MATERIAL_FIXTURE_NODES } from './material-fixture-source.mts'
import assert from 'node:assert/strict'
import {
  elementReference,
  expectClass,
  focusedElement,
  forEachBrowser,
  openEngineBridge,
  savedLanguage,
} from './engine-bridge-fixture.mjs'

const words = {
  fr: {
    rules: 'Options WoG',
    generator: 'Générateur de carte aléatoire',
    maps: /Parcourir les cartes/,
    castle: /Choisir le château|Choisis un château/,
    filters: 'Filtres',
    reset: 'Réinitialiser',
    players: 'Joueurs',
    close: 'Fermer',
    enabled: 'Oui',
  },
  en: {
    rules: 'Options WoG',
    generator: 'Random map generator',
    maps: /Browse maps/,
    castle: /Choose castle/,
    filters: 'Filters',
    reset: 'Reset',
    players: 'Players',
    close: 'Close',
    enabled: 'On',
  },
}
const lobby = {
  mode: 'lobby',
  lobbyReady: true,
  lobbyHumanCount: 1,
  selectedMap: 'The King and Queen',
  selectedFaction: 0,
  difficulty: 1,
  maps: [
    {
      index: 0,
      name: 'The King and Queen',
      width: 144,
      height: 144,
      players: 2,
      castleChoice: true,
      humanSeats: 1,
    },
    {
      index: 1,
      name: 'Another map',
      width: 72,
      height: 72,
      players: 4,
      humanSeats: 1,
    },
  ],
  players: [],
  factions: [
    { id: 0, name: 'Castle' },
    { id: 1, name: 'Rampart' },
  ],
  wogOptionsEditable: true,
  wogOptions: Array(30).fill(-1),
}

async function expectState({ summary, region }, expanded) {
  await region.waitFor({ state: expanded ? 'visible' : 'hidden' })
  assert.equal(await summary.getAttribute('aria-expanded'), String(expanded))
}

function accordion(scope, name) {
  return {
    summary: scope.getByRole('button', { name, exact: true }),
    region: scope.getByRole('region', { name, exact: true }),
  }
}

async function chooseRule({ bridge, text }, region) {
  const choice = region
    .getByRole('radio', { name: text.enabled, exact: true })
    .first()
  const settings = (value) => [value, ...lobby.wogOptions.slice(1)]
  await bridge.patch({ wogOptions: settings(-1) })
  await region.getByText(text.enabled, { exact: true }).first().tap()
  await bridge.lastCommand([109])
  await bridge.patch({ wogOptions: settings(1) })
  assert(await choice.isChecked())
  return { choice, reference: await elementReference(choice) }
}

async function toggleByKeyboard(journey, name) {
  const { page, bridge, text } = journey
  const item = accordion(page, name)
  const { summary, region } = item
  await expectState(item, false)
  const height = (await summary.boundingBox()).height
  await summary.focus()
  await page.keyboard.press('Enter')
  await expectState(item, true)
  assert.equal(
    (await summary.boundingBox()).height,
    height,
    'Summary retains its height when expanded',
  )
  assert.equal(
    await region.getAttribute('id'),
    await summary.getAttribute('aria-controls'),
    'Accessible summary/region linkage',
  )
  const selected =
    name === text.rules ? await chooseRule(journey, region) : null
  await summary.focus()
  await page.keyboard.press('Space')
  await expectState(item, false)
  assert.match(await focusedElement(page), new RegExp('^button "' + name + '"'))
  for (let update = 0; update < 10; update += 1) await bridge.patch({})
  await expectState(item, false)
  await summary.click()
  await expectState(item, true)
  if (selected) {
    assert.equal(
      await elementReference(selected.choice),
      selected.reference,
      'Collapse keeps the selected input mounted',
    )
    assert(await selected.choice.isChecked())
  }
  await summary.click()
  await expectState(item, false)
}

async function filterMaps({ page, text }) {
  const dialog = page.getByRole('dialog')
  const options = dialog.getByRole('group').getByRole('button')
  const search = dialog.getByRole('searchbox')
  const filters = accordion(dialog, text.filters)
  const close = async () => {
    await dialog.getByRole('button', { name: text.close, exact: true }).tap()
    await dialog.waitFor({ state: 'hidden' })
  }
  const openMaps = () => page.getByRole('button', { name: text.maps }).tap()
  await openMaps()
  await expectState(filters, false)
  await filters.summary.tap()
  await expectState(filters, true)
  assert.equal(
    await filters.region
      .getByRole('combobox', { name: text.players, exact: true })
      .count(),
    1,
  )
  await filters.summary.tap()
  await expectState(filters, false)
  await search.fill('Another')
  await dialog.getByRole('button', { name: text.reset }).waitFor()
  assert.equal(await options.count(), 1)
  await close()
  await page.getByRole('button', { name: text.castle }).tap()
  await options.getByText(/^(Castle|Château)$/).waitFor()
  assert.equal(await filters.summary.count(), 0, 'Castles expose no map filter')
  assert.equal(await search.count(), 0)
  await close()
  await openMaps()
  await expectState(filters, false)
  assert.equal(await search.inputValue(), '')
  assert.equal(await options.count(), 2)
  await close()
}

async function checkMaterialStructure(page, text) {
  for (const label of [text.rules, text.generator])
    await expectClass(
      accordion(page, label).summary,
      'MuiAccordionSummary-root',
      label + ' uses MUI',
    )
}

const legacyMarkup = `<div id="legacy"></div><script type="module">import{renderPreparedNodes}from"/web/ui/material-components.mjs";${MATERIAL_FIXTURE_NODES};const mountFixture=(host,fixture,options)=>renderPreparedNodes(host,materialFixtureNodes(host,fixture),options);const host=document.querySelector("#legacy");mountFixture(host,'<details open class="legacy-disclosure"><summary>Rules</summary><p>Retained content</p></details>');const[root]=host.children;root.addEventListener("toggle",()=>reportEngineCall("toggle",[root.open]));const style=getComputedStyle(root),summary=getComputedStyle(host.querySelector("[data-ui-accordion-summary]")),content=getComputedStyle(host.querySelector("[data-ui-accordion-content]"));reportEngineCall("finish",[style.borderTopWidth,style.borderRadius,summary.fontWeight,content.paddingLeft]);addEventListener("disclosure",event=>{root.open=event.detail.open;});</script>`

async function adaptLegacyDisclosure(context) {
  const page = await context.newPage()
  const bridge = await openEngineBridge(page, {
    modules: [],
    markup: legacyMarkup,
    eventName: 'disclosure',
  })
  const item = accordion(page, 'Rules')
  const content = page.getByText('Retained content')
  await expectState(item, true)
  assert(await content.isVisible())
  await expectClass(
    item.summary,
    'MuiAccordionSummary-root',
    'Existing disclosure markup uses real MUI',
  )
  assert.deepEqual(
    bridge.recorded('finish'),
    [['1px', '0px', '400', '12px']],
    'Adapted disclosures keep the shared finish',
  )
  await bridge.replace({ open: false })
  await expectState(item, false)
  await bridge.replace({ open: true })
  await expectState(item, true)
  assert(await content.isVisible())
  assert.deepEqual(
    bridge.recorded('toggle'),
    [[false], [true]],
    'Toggle controllers keep working',
  )
  assert.deepEqual(bridge.errors, [])
  await page.close()
}

await forEachBrowser(async ({ name, browser }) => {
  for (const language of ['fr', 'en']) {
    const context = await browser.newContext({
      hasTouch: true,
      storageState: savedLanguage(language),
    })
    const page = await context.newPage()
    const bridge = await openEngineBridge(page)
    const text = words[language]
    for (const viewport of [
      { width: 320, height: 568 },
      { width: 716, height: 279 },
    ]) {
      await page.setViewportSize(viewport)
      await bridge.replace(lobby)
      await checkMaterialStructure(page, text)
      for (const label of [text.rules, text.generator])
        await toggleByKeyboard({ page, bridge, text }, label)
      await filterMaps({ page, text })
    }
    await adaptLegacyDisclosure(context)
    assert.deepEqual(bridge.errors, [])
    await context.close()
  }
  console.log(
    'PASS',
    name,
    'real MUI accordions, keyboard, ARIA, fixed summary geometry, retained options and map filters in portrait/landscape FR/EN',
  )
})
