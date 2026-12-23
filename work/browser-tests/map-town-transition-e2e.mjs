import assert from 'node:assert/strict'
import {
  forEachBrowser,
  openEngineBridge,
  savedLanguage,
} from './engine-bridge-fixture.mjs'

const wording = {
  fr: { move: 'Marcher', end: 'Fin tour', more: 'Autres actions' },
  en: { move: 'Move', end: 'End turn', more: 'More actions' },
}
const frameSampler = `<script>
const boxOf=node=>{const {x,y,width,height}=node.getBoundingClientRect();return[x,y,width,height];};
const sample=()=>{const navigation=document.querySelector("#mobile-app nav");return{
 mode:document.querySelector("#mobile-app").dataset.mode,navigation:boxOf(navigation),
 buttons:[...navigation.children].filter(node=>node.tagName==="BUTTON"&&!node.hidden).map(node=>({label:node.textContent,box:boxOf(node),overflow:node.scrollHeight>node.clientHeight||node.scrollWidth>node.clientWidth})),
};};
addEventListener("transition",async({detail})=>{
 dispatchEvent(new CustomEvent("goonk-state",{detail}));
 const frames=[];
 for(let index=0;index<8;index++){await new Promise(requestAnimationFrame);frames.push(sample());}
 reportEngineCall("frames",frames);
});
addEventListener("stack",()=>{reportEngineCall("stack",["move","endturn"].map(action=>[...document.querySelector("#mobile-app nav>[data-ui="+action+"]").children].filter(node=>!node.classList.contains("MuiTouchRipple-root")).map(boxOf)));});
addEventListener("artwork",()=>{reportEngineCall("artwork",["heroes","towns"].map(action=>{const slot=document.querySelector("[data-ui="+action+"] .ui-button-art");return{slot:boxOf(slot),image:boxOf(slot.querySelector("img"))};}));});
</script>`
const mapState = {
  mode: 'map',
  turn: true,
  day: 57,
  heroName: 'Zydar',
  heroId: 1,
  movement: 1500,
  heroMana: 0,
  heroManaLimit: 10,
  hasPath: true,
  heroes: [
    { id: 1, index: 0, name: 'Zydar', movement: 1500, mana: 0, manaLimit: 10 },
  ],
  towns: [{ id: 1, index: 0, name: 'Goonkbourg' }],
  resources: [100, 103, 100, 100, 100, 100, 78830, 100],
  mapOverview: {
    width: 144,
    height: 144,
    level: 0,
    rect: { x: 630, y: 26, w: 144, h: 144 },
    view: { x: 7, y: 7, w: 594, h: 546 },
    viewport: { x: 45, y: 4, w: 20, h: 19 },
  },
}
const townState = {
  ...mapState,
  mode: 'town',
  townName: 'Goonkbourg',
  townId: 1,
  buildings: [],
}

async function checkFrames(bridge) {
  for (const state of [townState, mapState]) {
    const count = bridge.recorded('frames').length
    await bridge.emit('transition', state)
    while (bridge.recorded('frames').length === count) await bridge.settle()
    const frames = bridge.recorded('frames').at(-1)
    const settled = frames.at(-1)
    const painted = frames.filter(({ mode }) => mode === state.mode)
    assert(painted.length > 0)
    for (const [index, frame] of painted.entries())
      assert.deepEqual(
        frame,
        settled,
        `${state.mode}: controls move on frame ${index}`,
      )
    assert(settled.buttons.length > 0)
    for (const { box, overflow } of settled.buttons) {
      assert(box[3] >= 48, JSON.stringify(settled))
      assert(!overflow, JSON.stringify(settled))
    }
  }
}

async function checkLabels({ page, bridge, text, landscape }) {
  const navigation = page.getByRole('navigation', {
    name: /^(Game actions|Actions du jeu)$/,
  })
  for (const name of [text.move, text.end]) {
    const button = navigation.getByRole('button', { name })
    const label = button.getByText(name, { exact: true })
    assert(await label.isVisible())
  }
  if (!landscape) return
  await bridge.emit('stack')
  for (const [artwork, label] of bridge.recorded('stack').at(-1))
    assert(
      artwork[1] + artwork[3] <= label[1] + 1,
      `Artwork stays above its label ${JSON.stringify({ artwork, label })}`,
    )
  await navigation.getByRole('button', { name: text.more }).tap()
  await page.getByRole('menu').waitFor()
}

async function checkArtwork(bridge, landscape) {
  await bridge.emit('artwork')
  const icons = bridge.recorded('artwork').at(-1)
  assert.equal(icons.length, 2)
  for (const { slot, image } of icons) {
    assert.deepEqual(slot.slice(2), [24, 24])
    assert.deepEqual(image.slice(2), [24, 24])
  }
  assert(
    landscape || Math.abs(icons[0].slot[1] - icons[1].slot[1]) < 1,
    'Map artwork shares vertical alignment',
  )
}

await forEachBrowser(async ({ name, browser }) => {
  for (const [language, text] of Object.entries(wording))
    for (const viewport of [
      { width: 360, height: 659 },
      { width: 320, height: 568 },
      { width: 716, height: 279 },
      { width: 844, height: 390 },
    ]) {
      const page = await browser.newPage({
        viewport,
        hasTouch: true,
        serviceWorkers: 'block',
        storageState: savedLanguage(language),
      })
      const bridge = await openEngineBridge(page, { markup: frameSampler })
      const landscape = viewport.width > viewport.height
      await bridge.replace(mapState)
      await checkFrames(bridge)
      await checkLabels({ page, bridge, text, landscape })
      await checkArtwork(bridge, landscape)
      assert.deepEqual(bridge.errors, [])
      await page.close()
    }
  console.log(
    'PASS',
    name,
    'town→map first-frame geometry, visible stacked labels and equal artwork slots in FR/EN portrait/landscape',
  )
})
