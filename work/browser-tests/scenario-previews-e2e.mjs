import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import {
  inEachBrowser,
  openPageBridge,
  playerLanguage,
  untilAccepted,
  visibleBox,
} from './page-bridge-fixture.mjs'

const catalogue = JSON.parse(
  await readFile('web/scenario-previews.json', 'utf8'),
)
const paths = Object.keys(catalogue.previews)
const styles = [
  'mobile.css',
  'h3-theme.css',
  'mobile-upgrade.css',
  'lobby-choices.css',
]
const markup = `<style>canvas#canvas{display:none}#mobile-app{display:block}</style><div id="mobile-app"><div id="menu"><label><select id="mobile-map-select"></select></label></div></div><script type="module">
import"/web/i18n.mjs";import{createLobbyChoices}from"/web/lobby-choices.mjs";
window.Module={_vcmiMobilePreviewMap(){reportPageCall("native",[]);throw Error("Catalogue browsing must never parse a native map");}};
const paths=${JSON.stringify(paths)},menu=document.querySelector("#menu"),select=document.querySelector("select");
paths.forEach((path,index)=>select.add(new Option(path.split("/").at(-1),index)));
const state={mode:"lobby",maps:paths.map((path,index)=>({path,index,name:path,width:144,height:144,players:2,humanSeats:1,castleChoice:1})),selectedMap:paths[0]};
createLobbyChoices({menu,getState:()=>state}).update(state);
addEventListener("inspect",()=>{const images=[...document.querySelectorAll("[role=listbox] img,dialog img")];reportPageCall("images",[{total:images.length,ready:images.filter(image=>image.dataset.previewReady==="true").length,first:images[0]?.naturalWidth,last:images.at(-1)?.naturalWidth}]);});
</script>`

async function checkThumbnails({ page, picker, images }) {
  const first = images.first()
  const card = picker
    .getByRole('button')
    .filter({ has: page.getByAltText(/Aperçu/) })
    .first()
  for (const size of [
    { width: 390, height: 844 },
    { width: 844, height: 390 },
  ]) {
    await page.setViewportSize(size)
    await first.scrollIntoViewIfNeeded()
    await untilAccepted(
      () => visibleBox(first, 'First thumbnail'),
      (box) =>
        box.width >= 96 &&
        box.width <= 128.1 &&
        Math.abs(box.width - box.height) < 1,
      'Large square thumbnails',
    )
    const image = await visibleBox(first, 'First thumbnail')
    const bounds = await visibleBox(card, 'First map')
    assert(
      image.x >= bounds.x && image.right <= bounds.right,
      JSON.stringify({ image, bounds }),
    )
  }
}

await inEachBrowser(async ({ name, browser }) => {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    storageState: playerLanguage('fr'),
  })
  const bridge = await openPageBridge(page, { styles, modules: [], markup })
  const loaded = (accept, message) =>
    untilAccepted(
      async () => {
        await bridge.emit('inspect')
        return bridge.reported('images').at(-1)[0]
      },
      accept,
      message,
      30000,
    )
  await page.getByRole('button').first().click()
  const picker = page.getByRole('dialog')
  const images = picker.getByAltText(/Aperçu/)
  await loaded(
    ({ total, ready, first }) =>
      total === 357 && ready === 356 && first === 128,
    '357 entries and 356 real previews',
  )
  assert.equal(await images.count(), 357)
  await checkThumbnails({ page, picker, images })
  const search = picker.getByRole('searchbox')
  await search.fill('XL_WARZONE_A')
  const missing = picker.getByAltText('Aperçu indisponible')
  await missing.waitFor()
  assert.equal(await missing.getAttribute('title'), 'Aperçu indisponible')
  assert.equal(await picker.getByRole('img').count(), 1)
  await search.fill('')
  await images.last().scrollIntoViewIfNeeded()
  await loaded(({ last }) => last === 128, 'The last thumbnail loads on demand')
  assert.deepEqual(bridge.reported('native'), [])
  assert.deepEqual(bridge.errors, [])
  console.log(
    'PASS',
    name,
    '357 preloaded entries, 356 real previews, explicit unavailable map, large stable thumbnails and zero native map loads',
  )
})
