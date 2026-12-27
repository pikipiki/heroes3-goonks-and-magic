import assert from 'node:assert/strict'
import { forEachBrowser, openEngineBridge } from './engine-bridge-fixture.mjs'

const spaces = (height) => [64, 140, height - 72]
const options = Array.from(
  { length: 24 },
  (_unused, index) =>
    `<option value="${index}" ${index === 18 ? 'selected' : ''}>Option ${index}</option>`,
).join('')
const markup = (top) =>
  `<style>#fixture{position:absolute;left:16px;top:${top}px;width:240px}</style><div id="fixture"></div><template id="fixture-select"><select aria-label="Choix">${options}</select></template><script type="module">import{renderPreparedNodes,createMaterialSelects}from"/web/ui/material-components.mjs";const host=document.querySelector("#fixture");const template=document.querySelector("#fixture-select");renderPreparedNodes(host,template.content.childNodes);createMaterialSelects(host).update();host.addEventListener("change",event=>reportEngineCall("change",[event.target.value]));</script>`

async function chooseFirst(browser, size, top) {
  const context = await browser.newContext({ viewport: size, hasTouch: true })
  const page = await context.newPage()
  const bridge = await openEngineBridge(page, {
    styles: [],
    modules: [],
    markup: markup(top),
  })
  const combo = page.getByRole('combobox', { name: 'Choix' })
  const list = page.getByRole('listbox')
  await combo.waitFor()
  const trigger = await combo.boundingBox()
  await combo.tap()
  await list.waitFor()
  await list.getByRole('option').last().tap({ trial: true })
  const below = size.height - trigger.y - trigger.height - 12
  const expected = below >= 160 || below >= trigger.y - 12 ? 'down' : 'up'
  const menu = page.locator('[data-ui-select-direction=' + expected + ']')
  await menu.waitFor()
  const box = await menu.boundingBox()
  const details = JSON.stringify({ size, top, trigger, box })
  assert(
    box.y >= 4 &&
      (expected === 'up'
        ? box.y + box.height <= trigger.y + 1
        : box.y >= trigger.y + trigger.height - 1),
    'Menu chooses the available side ' + details,
  )
  const [first, last] = [
    await list.getByRole('option').first().boundingBox(),
    await list.getByRole('option').last().boundingBox(),
  ]
  assert(
    last.y + last.height - first.y > box.height,
    'Long options remain scrollable ' + details,
  )
  assert(
    last.y + last.height <= box.y + box.height + 1,
    'The last option scrolls into view ' + details,
  )
  await page.keyboard.press('Home')
  await page.keyboard.press('Enter')
  await list.waitFor({ state: 'hidden' })
  await combo.getByText('Option 0', { exact: true }).waitFor()
  await bridge.settle()
  assert.deepEqual(
    bridge.recorded('change'),
    [['0']],
    'One native change from keyboard selection',
  )
  assert.deepEqual(bridge.errors, [])
  await context.close()
}

await forEachBrowser(async ({ name, browser }) => {
  for (const size of [
    { width: 320, height: 568 },
    { width: 390, height: 844 },
    { width: 716, height: 279 },
    { width: 844, height: 390 },
  ])
    for (const top of spaces(size.height)) await chooseFirst(browser, size, top)
  console.log(
    'PASS',
    name,
    'adaptive Select placement, long-list scroll and native selection at three positions in portrait/landscape',
  )
})
