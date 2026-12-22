import assert from 'node:assert/strict'
import {
  inEachBrowser,
  openPageBridge,
  playerLanguage,
  untilAccepted,
  visibleBox,
} from './page-bridge-fixture.mjs'

const deviceScript = `<script>
let retained=59;
Object.defineProperty(window,"scrollY",{configurable:true,get:()=>retained});
Object.defineProperty(window,"orientation",{configurable:true,get:()=>innerWidth>innerHeight?90:0});
for(const key of ["offsetTop","pageTop"])Object.defineProperty(visualViewport,key,{configurable:true,get:()=>retained});
const clip=document.createElement("style");clip.textContent="html.goonk-mobile body{overflow:hidden!important}";
addEventListener("clip",({detail})=>{if(detail)document.head.append(clip);else clip.remove();});
addEventListener("retained",({detail:{offset,announce}})=>{retained=offset;document.body.style.transform="translateY(-"+offset+"px)";dispatchEvent(new Event(announce));});
</script>`

async function reaches(page, bridge, endTurn) {
  const box = await visibleBox(endTurn, 'End turn is shown')
  const turns = () => bridge.commands(3).length
  const before = turns()
  await page.touchscreen.tap(box.x + box.width / 2, box.bottom - 2)
  await bridge.settle()
  return turns() - before
}

await inEachBrowser(async ({ name, browser }) => {
  const page = await browser.newPage({
    viewport: { width: 430, height: 873 },
    hasTouch: true,
    storageState: playerLanguage('en'),
  })
  const bridge = await openPageBridge(page, { markup: deviceScript })
  const endTurn = page.getByRole('button', { name: 'End turn', exact: true })
  await bridge.emit('clip', true)
  await bridge.state({
    mode: 'map',
    turn: true,
    day: 3,
    heroName: 'Marius',
    resources: [120, 109, 120, 110, 110, 113, 106900, 100],
  })
  await bridge.emit('retained', { offset: 59, announce: 'resize' })
  await untilAccepted(
    () => visibleBox(endTurn, 'End turn is shown'),
    (box) => box.bottom > 873 - 59 && box.bottom <= 874,
    'The bottom action follows the retained scroll',
  )
  assert.equal(
    await reaches(page, bridge, endTurn),
    0,
    'Old body overflow reproduces the actual iPhone clipped hit target',
  )
  await bridge.emit('clip', false)
  assert.equal(
    await reaches(page, bridge, endTurn),
    1,
    'Removing only the body clip restores the lower part of the button',
  )
  for (const size of [
    { width: 932, height: 430 },
    { width: 430, height: 873 },
  ]) {
    await page.setViewportSize(size)
    const offset = size.width < size.height ? 59 : 0
    await bridge.emit('retained', { offset, announce: 'orientationchange' })
    await untilAccepted(
      () => visibleBox(endTurn, 'End turn is shown'),
      (box) => box.bottom <= size.height + 1 && box.right <= size.width + 1,
      'Bottom action remains on screen after rotation',
    )
    assert.equal(
      await reaches(page, bridge, endTurn),
      1,
      'Bottom action remains hittable after rotation',
    )
    const before = bridge.commands(3).length
    await endTurn.tap()
    await bridge.settle()
    assert.equal(bridge.commands(3).length, before + 1)
  }
  assert.deepEqual(bridge.errors, [])
  console.log(
    'PASS',
    name,
    'actual iPhone retained-scroll clipping regression and rotation hits',
  )
})
