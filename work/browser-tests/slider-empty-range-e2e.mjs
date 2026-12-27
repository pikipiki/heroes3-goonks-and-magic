import { MATERIAL_FIXTURE_NODES } from './material-fixture-source.mts'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import {
  eventually,
  forEachBrowser,
  openEngineBridge,
} from './engine-bridge-fixture.mjs'

const markup = `<style>main{width:240px;margin:24px}</style><main></main><script type="module">import*as ui from"/web/ui/mui-runtime.mjs";${MATERIAL_FIXTURE_NODES};const mountFixture=(host,fixture,options)=>ui.renderMaterialNodes(host,materialFixtureNodes(host,fixture),options);const host=document.querySelector("main");mountFixture(host,'<input id="amount" type="range" min="0" max="0" value="0" aria-label="Quantity" disabled>');for(const name of["input","change"])host.addEventListener(name,event=>reportEngineCall("field",[name,event.target.value]));window.addEventListener("stock",event=>{const field=document.getElementById("amount"),{max,value}=event.detail;field.max=String(max);field.disabled=max===0;field.value=String(value);ui.syncMaterialFields(document.body);});</script>`

const rail = { x: 32, width: 240 }

async function railColour(page, share, middle) {
  const clip = {
    x: Math.round(rail.x + rail.width * share),
    y: Math.round(middle),
    width: 2,
    height: 1,
  }
  const { channels } = await sharp(await page.screenshot({ clip })).stats()
  return channels.slice(0, 3).map(({ mean }) => mean)
}

async function expectSlider(page, { value, max, share }) {
  const slider = page.getByRole('slider', { name: 'Quantity' })
  assert.equal(await slider.inputValue(), String(value))
  assert.equal(await slider.getAttribute('max'), String(max))
  assert.equal(await slider.getAttribute('aria-valuemax'), String(max))
  assert.equal(await slider.isDisabled(), max === 0)
  const position = async () => {
    const thumb = await slider.boundingBox()
    return (thumb.x + thumb.width / 2 - rail.x) / rail.width
  }
  await eventually(
    position,
    (place) => Math.abs(place - share) < 0.01,
    `The thumb stands at ${share} of the rail`,
  )
  const box = await slider.boundingBox()
  const middle = box.y + box.height / 2
  const filled = await railColour(page, 0.25, middle)
  const empty = await railColour(page, 0.85, middle)
  const contrast = Math.max(
    ...filled.map((level, index) => Math.abs(level - empty[index])),
  )
  assert.equal(
    contrast > 20,
    share > 0.25,
    `The track fills up to the thumb: ${filled} / ${empty}`,
  )
  return slider
}

await forEachBrowser(async ({ name, browser }) => {
  const page = await browser.newPage({ viewport: { width: 360, height: 640 } })
  const bridge = await openEngineBridge(page, {
    styles: ['ui/tokens.css'],
    modules: [],
    eventName: 'stock',
    markup,
  })
  await page.getByRole('slider', { name: 'Quantity' }).waitFor()
  await expectSlider(page, { value: 0, max: 0, share: 0 })
  await bridge.replace({ max: 10, value: 5 })
  const slider = await expectSlider(page, { value: 5, max: 10, share: 0.5 })
  await slider.focus()
  await page.keyboard.press('ArrowRight')
  await bridge.settle()
  await expectSlider(page, { value: 6, max: 10, share: 0.6 })
  assert.deepEqual(bridge.recorded('field'), [
    ['input', '6'],
    ['change', '6'],
  ])
  await bridge.replace({ max: 0, value: 0 })
  await expectSlider(page, { value: 0, max: 0, share: 0 })
  await bridge.replace({ max: 4, value: 0 })
  await expectSlider(page, { value: 0, max: 4, share: 0 })
  assert.deepEqual(bridge.errors, [])
  console.log(
    'PASS',
    name,
    'empty range stays left, native bounds preserved, midpoint/keyboard and stock refill remain functional',
  )
})
