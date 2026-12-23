import assert from 'node:assert/strict'
import {
  eventually,
  forEachBrowser,
  openEngineBridge,
  savedLanguage,
} from './engine-bridge-fixture.mjs'

const markup = `<style>
html,body{margin:0}#mobile-app{position:relative;width:360px;height:660px;container:goonk-viewport/size}
.scene-tools{position:absolute;top:64px;left:8px;display:flex;gap:6px}
.scene-tools .map-center{width:79px;height:58px}.scene-tools .map-castle{width:90px;height:58px}.scene-tools [data-mithril-open]{width:69px;height:58px}
#mobile-overview{position:absolute;top:64px;width:122px;height:122px}
.mobile-nav{position:absolute;left:0;right:0;bottom:0;display:flex;gap:4px}
</style><div id="mobile-app" data-mode="map"><div class="scene-tools"><button class="map-center">Héros</button><button class="map-castle">Château</button></div><canvas id="mobile-overview" role="img" aria-label="Aperçu"></canvas><nav class="mobile-nav"><button data-ui="move" class="primary">Marcher</button><button data-ui="heroes">Troupes</button><button data-ui="towns">Villes</button><button data-ui="endturn">Fin tour</button></nav></div>
<script type="module">
import{createMithrilEnhancements}from"/web/mithril-enhancements.mjs";
import{placeMithrilAction,useNavigation}from"/web/ui/material-components.mjs";
const root=document.querySelector("#mobile-app"),nav=root.querySelector("nav"),overview=root.querySelector("canvas");
const mithril=createMithrilEnhancements({root,command:(...args)=>reportEngineCall("command",args)});
mithril.update({mode:"map",turn:true,mithrilEnabled:true,mithril:{revision:1,offers:[]}});
addEventListener("goonk-state",event=>{overview.style.left=event.detail.left+"px";placeMithrilAction(root);useNavigation(nav);});
</script>`

function overlaps(first, second) {
  return (
    first.x < second.x + second.width &&
    first.x + first.width > second.x &&
    first.y < second.y + second.height &&
    first.y + first.height > second.y
  )
}

await forEachBrowser(async ({ name, browser }) => {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    storageState: savedLanguage('fr'),
  })
  const bridge = await openEngineBridge(page, {
    styles: ['ui/components.css'],
    modules: [],
    markup,
  })
  const place = (left) => bridge.replace({ left })
  const nav = page.getByRole('navigation')
  const more = nav.getByRole('button', { name: /^(Plus|Autres actions)/ })
  const menu = page.getByRole('menu', { includeHidden: true })
  const inMenu = menu.getByRole('menuitem', {
    name: /Mithril/i,
    includeHidden: true,
  })
  const inScene = page.getByRole('button', { name: /Mithril/i })
  const overview = page.getByRole('img', { name: 'Aperçu' })
  const labels = async (locator) =>
    (await locator.allInnerTexts()).map((label) => label.trim())

  for (let update = 0; update < 4; update += 1) await place(230)
  await more.waitFor()
  assert.equal(await inMenu.count(), 1, 'Overlapping Mithril moves into Plus')
  assert.equal(
    await inScene.count(),
    0,
    'No Mithril button remains over the minimap',
  )
  assert.deepEqual(await labels(nav.getByRole('button')), [
    'Marcher',
    'Fin tour',
    'Villes',
    'Plus',
  ])
  await more.tap()
  await inMenu.waitFor()
  assert.deepEqual(await labels(menu.getByRole('menuitem')), [
    'Troupes',
    'Mithril',
  ])
  await inMenu.tap()
  await bridge.lastCommand([1201, 1])
  assert.equal(bridge.commands().length, 1, 'Mithril still opens from Plus')

  await bridge.clear()
  await place(640)
  await inScene.waitFor()
  const castle = await page
    .getByRole('button', { name: 'Château' })
    .boundingBox()
  const box = await inScene.boundingBox()
  assert(
    box.y === castle.y && box.x >= castle.x + castle.width,
    'Mithril returns beside a clear minimap',
  )
  assert.equal(overlaps(box, await overview.boundingBox()), false)
  await more.waitFor({ state: 'hidden' })

  await place(230)
  await more.tap()
  await inMenu.waitFor()
  await place(640)
  await menu.waitFor({ state: 'hidden' })
  await eventually(
    () => inScene.count(),
    (count) => count === 1,
    'Mithril is a plain button again',
  )
  await inScene.tap()
  await bridge.lastCommand([1201, 1])
  assert.equal(
    bridge.commands().length,
    1,
    'Mithril remains tappable when it leaves an open Plus menu',
  )
  assert.deepEqual(bridge.errors, [])
  console.log('PASS', name, 'mithril minimap overflow')
})
