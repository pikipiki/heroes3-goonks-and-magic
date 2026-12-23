import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import {
  forEachBrowser,
  openEngineBridge,
  savedLanguage,
  visibleBox,
} from './engine-bridge-fixture.mjs'

const styles = ['mobile.css', 'ui/material-components.css']
const markup = `<style>body{margin:0}canvas#canvas{display:none}#mobile-app{position:fixed;inset:0;container-type:size;container-name:goonk-viewport}.scene-tools{display:flex}</style><section id="mobile-app" data-mode="map"><div class="scene-tools"></div></section><script type="module">
import{createMithrilEnhancements}from"/web/mithril-enhancements.mjs";
document.documentElement.classList.add("goonk-mobile");
let model;
const view=createMithrilEnhancements({root:document.querySelector("#mobile-app"),command:(...args)=>{reportEngineCall("command",args);queueMicrotask(()=>view.update(model));}});
addEventListener("goonk-state",event=>{model=event.detail;view.update(model);});
addEventListener("inspect",()=>{const node=document.querySelector("[data-mithril-prices]"),content=document.querySelector(".mithril-content");reportEngineCall("finish",[{radius:getComputedStyle(node).borderRadius,library:node.classList.contains("MuiButton-root"),fits:content.scrollWidth<=content.clientWidth}]);});
</script>`

async function informationTexts(language) {
  const file = language === 'fr' ? 'french' : 'english'
  const texts = JSON.parse(
    await readFile(
      `mod/tum-era/content/translation/tum-era-ui-${file}.json`,
      'utf8',
    ),
  )
  const text = (key) => texts[`tum-era.mithril.display.${key}`]
  return {
    total: text('total').replace('%d', '100').replace('%s', text('plural')),
    title: text('title'),
    help: text('help'),
    prices: Array.from({ length: 11 }, (_, index) => text(`price.${index}`)),
  }
}

async function checkPrices({ page, bridge, information, closeName }) {
  await bridge.replace({
    mode: 'map',
    turn: true,
    mithrilEnabled: true,
    mithrilDisplayEnabled: true,
    mithril: { amount: 100, revision: 0, information, offers: [] },
  })
  const panel = page.getByRole('dialog', { name: 'Mithril' })
  await page.getByRole('button', { name: 'Mithril', exact: true }).tap()
  const toggle = panel.getByRole('button', {
    name: information.title,
    exact: true,
  })
  await toggle.tap()
  const rows = panel.getByRole('listitem')
  await rows.last().waitFor()
  assert.equal(await rows.count(), 11)
  const target = await visibleBox(toggle, 'Price toggle is shown')
  assert(target.width >= 48 && target.height >= 48, JSON.stringify(target))
  await rows.last().scrollIntoViewIfNeeded()
  assert(await rows.last().isVisible())
  await bridge.emit('inspect')
  assert.deepEqual(
    bridge.recorded('finish').at(-1),
    [{ radius: '0px', library: true, fits: true }],
    'Square library button and no horizontal text overflow',
  )
  const close = panel.getByRole('button', { name: closeName, exact: true })
  const box = await visibleBox(close, 'Close is shown')
  assert(box.width >= 48 && box.height >= 48)
  await close.tap()
  await panel.waitFor({ state: 'hidden' })
  await bridge.settle()
  assert.deepEqual(bridge.commands(), [
    [1201, 1],
    [1201, 0],
  ])
  return { panel, toggle, close }
}

async function checkReadOnly({ page, bridge }, { panel, toggle, close }) {
  await bridge.replace({
    mode: 'map',
    turn: true,
    mithrilEnabled: false,
    mithrilDisplayEnabled: true,
    mithril: {
      amount: 1,
      revision: 0,
      information: { total: '1' },
      offers: [],
    },
  })
  const open = page.getByRole('button', { name: 'Mithril', exact: true })
  await open.tap()
  await panel.getByText('1', { exact: true }).waitFor()
  assert.equal(await toggle.count(), 0)
  assert.equal(
    await panel.getByRole('button').count(),
    1,
    'Close is the only action of the read-only panel',
  )
  await close.tap()
  await bridge.replace({
    mode: 'map',
    turn: true,
    mithrilEnabled: false,
    mithrilDisplayEnabled: false,
  })
  await open.waitFor({ state: 'hidden' })
}

await forEachBrowser(async ({ name, browser }) => {
  for (const language of ['en', 'fr'])
    for (const viewport of [
      { width: 320, height: 568 },
      { width: 430, height: 932 },
      { width: 568, height: 280 },
      { width: 1440, height: 900 },
    ]) {
      const page = await browser.newPage({
        viewport,
        hasTouch: true,
        storageState: savedLanguage(language),
      })
      const bridge = await openEngineBridge(page, {
        styles,
        modules: [],
        markup,
      })
      const information = await informationTexts(language)
      const closeName = language === 'fr' ? 'Fermer' : 'Close'
      const scene = { page, bridge, information, closeName }
      await checkReadOnly(scene, await checkPrices(scene))
      assert.deepEqual(bridge.errors, [])
      await page.close()
    }
  console.log(
    'PASS',
    name,
    'Mithril information: FR/EN, four viewports, read-only prices and single close',
  )
})
