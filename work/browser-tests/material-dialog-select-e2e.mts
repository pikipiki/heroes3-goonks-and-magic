import { MATERIAL_FIXTURE_NODES } from './material-fixture-source.mts'
import assert from 'node:assert/strict'
import {
  focusedElement,
  forEachBrowser,
  openEngineBridge,
  eventually,
} from './engine-bridge-fixture.mjs'

import type { DialogScene } from './material-dialog-select-e2e.types.mts'

const markup = `<style>body{margin:0}canvas{position:absolute;top:0;visibility:hidden}#mobile-app{position:relative;width:100vw;height:100vh}.native-pane{position:absolute;inset:16px;margin:0;width:auto;max-width:none;background:#302318;color:white}.native-pane[hidden]{display:none!important}</style><section id="mobile-app"></section><script type="module">
import{renderMaterialNodes,renderMaterialSelect,createMaterialDialogBoundary,createMaterialElement}from"/web/ui/mui-runtime.mjs";${MATERIAL_FIXTURE_NODES};const mountFixture=(host,fixture,options)=>renderMaterialNodes(host,materialFixtureNodes(host,fixture),options);
import{createPopupMenu}from"/web/ui/material-components.mjs";
mountFixture(document.querySelector("#mobile-app"),\`<button id="launch">Open settings</button><dialog id="pane" class="native-pane" aria-hidden="true" aria-labelledby="pane-title" open hidden><h2 id="pane-title">Settings</h2><div id="select-host"></div><button id="menu-anchor">More actions</button><div id="menu-host"></div></dialog>\`);
const pane=document.querySelector("#pane");
let selected="a";
const paint=()=>renderMaterialSelect(document.querySelector("#select-host"),{label:"Army filter",value:selected,options:[{value:"a",label:"All armies"},{value:"b",label:"Commanders"}],onChange:value=>{selected=value;reportEngineCall("change",[value]);paint();}});
paint();
const boundary=createMaterialDialogBoundary(pane,{onClose:(event,reason)=>{reportEngineCall("close",[reason]);pane.hidden=true;boundary.setOpen(false);}});
const popup=createPopupMenu({anchor:document.querySelector("#menu-anchor"),container:pane,role:"menu",label:"Army actions"});
const action=createMaterialElement("button");action.textContent="Inspect army";popup.setItems([action]);
document.querySelector("#launch").addEventListener("click",()=>{pane.hidden=false;boundary.setOpen(true);});
addEventListener("inspect",()=>reportEngineCall("pane",[pane.getAttribute("aria-hidden"),popup.open]));
addEventListener("dispose",()=>{popup.dispose();boundary.dispose();});
</script>`

async function checkSelect({
  page,
  bridge,
  settings,
}: DialogScene): Promise<void> {
  const filter = settings.getByRole('combobox', { name: 'Army filter' })
  const list = page.getByRole('listbox')
  const closes = bridge.recorded('close').length
  const changes = bridge.recorded('change').length
  await filter.click()
  await list.waitFor()
  assert.equal(
    await settings.getByRole('listbox', { includeHidden: true }).count(),
    0,
    'The accessible list opens outside the native dialog',
  )
  await page.keyboard.press('Escape')
  await list.waitFor({ state: 'hidden' })
  await eventually(
    () => focusedElement(filter),
    Boolean,
    'Select restores its trigger focus',
  )
  const previous = await filter.innerText()
  const next = previous === 'All armies' ? 'Commanders' : 'All armies'
  await filter.click()
  await page.getByRole('option', { name: next, exact: true }).click()
  await list.waitFor({ state: 'hidden' })
  await settings.getByText(next, { exact: true }).waitFor()
  await bridge.settle()
  assert.deepEqual(
    bridge.recorded('change').slice(changes),
    [[next === 'Commanders' ? 'b' : 'a']],
    'Selection produces one native change',
  )
  assert.equal(
    bridge.recorded('close').length,
    closes,
    'Select Escape does not close its parent',
  )
}

async function checkNestedMenu({
  page,
  bridge,
  settings,
}: DialogScene): Promise<void> {
  const closes = bridge.recorded('close').length
  await settings
    .getByRole('button', { name: 'More actions', exact: true })
    .click()
  const menu = page.getByRole('menu', { name: 'Army actions' })
  await page.getByText('Inspect army', { exact: true }).focus()
  await page.keyboard.press('Escape')
  await menu.waitFor({ state: 'hidden' })
  await bridge.emit('inspect')
  const inspectedPane = bridge.recorded('pane').at(-1)

  if (inspectedPane === undefined) {
    throw new Error('Missing menu inspection')
  }

  const [paneHidden, menuOpen] = inspectedPane
  assert.equal(menuOpen, false, 'Nested actual popup menu receives Escape')
  assert.notEqual(paneHidden, 'true', 'The active pane stays accessible')
  assert.equal(
    bridge.recorded('close').length,
    closes,
    'Nested Menu Escape does not close its parent',
  )
}

await forEachBrowser(async ({ name, browser }) => {
  const page = await browser.newPage()
  page.setDefaultTimeout(7000)
  const bridge = await openEngineBridge(page, {
    styles: [],
    modules: [],
    markup,
  })
  const settings = page.getByRole('dialog', { name: 'Settings', exact: true })
  for (const viewport of [
    { width: 320, height: 568 },
    { width: 716, height: 279 },
  ]) {
    await page.setViewportSize(viewport)
    await page.getByRole('button', { name: 'Open settings' }).click()
    await settings.waitFor()
    const closes = bridge.recorded('close').length
    await checkSelect({ page, bridge, settings })
    await checkNestedMenu({ page, bridge, settings })
    await settings.getByRole('combobox').focus()
    await page.keyboard.press('Escape')
    await settings.waitFor({ state: 'hidden' })
    assert.equal(bridge.recorded('close').length, closes + 1)
    await eventually(
      async () => {
        await bridge.emit('inspect')
        const closedPane = bridge.recorded('pane').at(-1)

        if (closedPane === undefined) {
          throw new Error('Missing dialog inspection')
        }

        return closedPane[0]
      },
      (paneHidden) => paneHidden === 'true',
      'Original native aria-hidden is restored on close',
    )
  }
  await bridge.emit('dispose')
  assert.deepEqual(bridge.errors, [])
  console.log(
    'PASS',
    name,
    'native dialog Select body portal, one change, nested Menu Escape, active Paper accessibility and restoration',
  )
})
