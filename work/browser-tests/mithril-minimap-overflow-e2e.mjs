import assert from 'node:assert/strict'
import {
  boxesOverlap,
  inEachBrowser,
  openPageBridge,
  playerLanguage,
  untilAccepted,
  visibleBox,
} from './page-bridge-fixture.mjs'

const markup = `<style>html,body{margin:0}canvas#canvas{display:none}#mobile-app{position:relative;width:360px;height:660px;container:goonk-viewport/size}
.scene-tools{position:absolute;top:64px;left:8px;display:flex;gap:6px}
.scene-tools .map-center{width:79px;height:58px}.scene-tools .map-castle{width:90px;height:58px}.scene-tools [data-mithril-open]{width:69px;height:58px}
#mobile-overview{position:absolute;top:64px;width:122px;height:122px}
.mobile-nav{position:absolute;left:0;right:0;bottom:0;display:flex;gap:4px}</style>
<div id="mobile-app" data-mode="map"><div class="scene-tools" role="group" aria-label="Scene tools"><button class="map-center">Héros</button><button class="map-castle">Château</button></div><canvas id="mobile-overview" role="img" aria-label="Minimap"></canvas><nav class="mobile-nav" aria-label="Actions"><button data-ui="move" class="primary">Marcher</button><button data-ui="heroes">Troupes</button><button data-ui="towns">Villes</button><button data-ui="endturn">Fin tour</button></nav></div>
<script type="module">
import"/web/i18n.mjs";import{createMithrilEnhancements}from"/web/mithril-enhancements.mjs";import{placeMithrilAction,useNavigation}from"/web/ui/material-components.mjs";
const root=document.querySelector("#mobile-app"),nav=root.querySelector(".mobile-nav");
const mithril=createMithrilEnhancements({root,command:(...args)=>reportPageCall("command",args)});
mithril.update({mode:"map",turn:true,mithrilEnabled:true,mithril:{revision:1,offers:[]}});
addEventListener("fit",event=>{document.querySelector("#mobile-overview").style.left=event.detail+"px";placeMithrilAction(root);useNavigation(nav);});
</script>`

const namesOf = async (items) => {
  const names = await items.allInnerTexts()
  return names.map((label) => label.split('\n').at(-1).trim())
}

async function checkOverflow({ page, bridge }) {
  const tools = page.getByRole('group', { name: 'Scene tools' })
  const beside = tools.getByRole('button', { name: 'Mithril' })
  const navigation = page.getByRole('navigation', { name: 'Actions' })
  const more = navigation.getByRole('button', { name: 'Autres actions' })
  const inMenu = page.getByRole('menuitem', { name: 'Mithril' })
  for (let pass = 0; pass < 4; pass += 1) await bridge.emit('fit', 230)
  await more.waitFor()
  assert.match(await more.innerText(), /Plus$/u)
  assert.equal(await beside.count(), 0, 'Overlapping Mithril leaves the map')
  assert.deepEqual(await namesOf(navigation.getByRole('button')), [
    'Marcher',
    'Fin tour',
    'Villes',
    'Plus',
  ])
  await more.tap()
  await inMenu.waitFor()
  assert.deepEqual(await namesOf(page.getByRole('menuitem')), [
    'Troupes',
    'Mithril',
  ])
  await inMenu.tap()
  await bridge.settle()
  assert.deepEqual(
    bridge.commands(),
    [[1201, 1]],
    'Mithril still opens from Plus',
  )
  await bridge.emit('fit', 640)
  await beside.waitFor()
  const minimap = page.getByRole('img', { name: 'Minimap' })
  assert(
    !boxesOverlap(
      await visibleBox(beside, 'Mithril is shown'),
      await visibleBox(minimap, 'Minimap is shown'),
    ),
    'Mithril returns beside a clear minimap',
  )
  await more.waitFor({ state: 'hidden' })
  await bridge.emit('fit', 230)
  await more.tap()
  await inMenu.waitFor()
  await bridge.emit('fit', 640)
  await beside.waitFor()
  await untilAccepted(
    () => page.getByRole('menu').count(),
    (count) => count === 0,
    'The open menu closes with its last entry',
  )
  assert.equal(await beside.getAttribute('role'), null)
  await beside.tap()
  await bridge.settle()
  assert.deepEqual(
    bridge.commands().slice(1),
    [[1201, 1]],
    'Mithril remains tappable when it leaves an open Plus menu',
  )
}

await inEachBrowser(async ({ name, browser }) => {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    storageState: playerLanguage('fr'),
  })
  const bridge = await openPageBridge(page, {
    styles: ['ui/components.css'],
    modules: [],
    markup,
  })
  await checkOverflow({ page, bridge })
  assert.deepEqual(bridge.errors, [])
  console.log('PASS', name, 'mithril minimap overflow')
})
