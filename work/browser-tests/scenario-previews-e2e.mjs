import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import sharp from 'sharp'
import {
  assertInside,
  colourSpread,
  eventually,
  forEachBrowser,
  openEngineBridge,
  savedLanguage,
} from './engine-bridge-fixture.mjs'

const paths = Object.keys(
  JSON.parse(readFileSync('web/scenario-previews.json')).previews,
)
const sizes = [
  { width: 390, height: 844 },
  { width: 844, height: 390 },
]
const styles = [
  'mobile.css',
  'h3-theme.css',
  'mobile-upgrade.css',
  'lobby-choices.css',
]
const markup = `<div id="mobile-app" style="display:block"><div id="menu"></div></div><script type="module">
import{createLobbyChoices}from"/web/lobby-choices.mjs";
Object.assign(globalThis.Module??={},{lengthBytesUTF8:text=>text.length,stringToUTF8(){},_malloc:()=>8,_free(){},_vcmiMobilePreviewMap(){reportEngineCall("native-preview",[]);throw Error("Catalogue browsing must never parse a native map");}});
const menu=document.querySelector("#menu");let choices,state;
addEventListener("goonk-state",event=>{state=event.detail;if(!choices){
const label=document.createElement("label"),select=document.createElement("select");select.id="mobile-map-select";
for(const map of state.maps)select.add(new Option(map.path.split("/").at(-1),map.index));
label.append(select);menu.append(label);choices=createLobbyChoices({menu,getState:()=>state});}
choices.update(state);});
</script>`
const lobby = {
  mode: 'lobby',
  maps: paths.map((path, index) => ({
    path,
    index,
    name: path,
    width: 144,
    height: 144,
    players: 2,
    humanSeats: 1,
    castleChoice: 1,
  })),
  selectedMap: paths[0],
}

async function expectDecoded(image, message) {
  await image.scrollIntoViewIfNeeded()
  const source = await image.getAttribute('src')
  assert.match(source, /^data:image\//, message)
  const { width } = await sharp(
    Buffer.from(source.split(',')[1], 'base64'),
  ).metadata()
  assert.equal(width, 128, message)
  await eventually(
    () => colourSpread(image),
    (spread) => spread > 5,
    message + ' is painted',
  )
}

async function checkThumbnails(page, cards, name) {
  const first = cards.first()
  const image = first.getByRole('img')
  for (const size of sizes) {
    await page.setViewportSize(size)
    await expectDecoded(image, 'The first terrain preview')
    const box = await image.boundingBox()
    assert(
      box.width >= 96 &&
        box.width <= 128.1 &&
        Math.abs(box.width - box.height) < 1,
      JSON.stringify(box),
    )
    assertInside(
      box,
      await first.boundingBox(),
      'The thumbnail stays in its card',
    )
    await page.screenshot({
      path: `/tmp/scenario-previews-${name}-${size.width}.png`,
    })
  }
}

async function openCatalogue(browser, state) {
  const page = await browser.newPage({
    viewport: sizes[0],
    hasTouch: true,
    storageState: savedLanguage('fr'),
  })
  const bridge = await openEngineBridge(page, { styles, modules: [], markup })
  await bridge.replace(state)
  await page.getByRole('button', { name: /003-GOONKS-WOG/ }).click()
  return { page, bridge, dialog: page.getByRole('dialog') }
}

async function checkUnlistedMap(browser) {
  const unlisted = { ...lobby.maps[0], path: 'Maps/CARTE-AJOUTEE.h3m' }
  const { page, bridge, dialog } = await openCatalogue(browser, {
    ...lobby,
    maps: [...lobby.maps, { ...unlisted, index: lobby.maps.length }],
  })
  await dialog.getByRole('searchbox').fill('CARTE-AJOUTEE')
  const card = dialog.getByRole('group').getByRole('button')
  await card.getByRole('img', { name: 'Aperçu indisponible' }).waitFor()
  assert.equal(await card.count(), 1)
  await bridge.settle()
  assert.deepEqual(bridge.recorded('native-preview'), [])
  assert.deepEqual(bridge.errors, [])
  await page.close()
}

await forEachBrowser(async ({ name, browser }) => {
  await checkUnlistedMap(browser)
  const { page, bridge, dialog } = await openCatalogue(browser, lobby)
  const cards = dialog.getByRole('group').getByRole('button')
  const ready = cards.getByRole('img', {
    name: 'Aperçu du terrain de la carte',
    exact: true,
  })
  const search = dialog.getByRole('searchbox')
  await eventually(
    () => ready.count(),
    (count) => count === 356,
    'Every available preview is ready',
  )
  assert.equal(await cards.getByRole('img').count(), 357)
  await checkThumbnails(page, cards, name)

  await search.fill('XL_WARZONE_A')
  await dialog
    .getByRole('status')
    .filter({ hasText: /^1 carte$/ })
    .waitFor()
  assert.equal(await cards.count(), 1)
  assert.equal(
    await cards.getByRole('img').getAttribute('alt'),
    'Aperçu indisponible',
  )
  assert.match(
    await cards.ariaSnapshot(),
    /Aperçu indisponible .*Aperçu indisponible"/,
    'The card also writes that its preview is unavailable',
  )

  await search.fill('')
  await eventually(
    () => cards.count(),
    (count) => count === 357,
    'The whole catalogue returns',
  )
  await expectDecoded(cards.last().getByRole('img'), 'The last terrain preview')
  assert.deepEqual(bridge.recorded('native-preview'), [])
  assert.deepEqual(bridge.errors, [])
  console.log(
    'PASS',
    name,
    '357 preloaded entries, 356 real previews, explicit unavailable map, large stable thumbnails and zero native map loads',
  )
})
