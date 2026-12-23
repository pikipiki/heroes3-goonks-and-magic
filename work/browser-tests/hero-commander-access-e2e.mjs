import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import path from 'node:path'
import {
  assertInside,
  expectClass,
  forEachBrowser,
  openEngineBridge,
  savedLanguage,
} from './engine-bridge-fixture.mjs'
import { screenCases, stateFor } from './material-screen-cases.mjs'

const output = process.env.REVIEW_OUTPUT || '/tmp/goonk-hero-commander-access'
const labels = { fr: 'Commandant', en: 'Commander' }
const nativeAtlas =
  '<script>addEventListener("keydown",event=>{if(event.key!=="F9")return;const atlas=document.createElement("canvas");atlas.width=atlas.height=48;atlas.getContext("2d").fillRect(0,0,48,48);window.goonkHeroIconAtlas=atlas;});</script>'
const caseState = (name) => stateFor(screenCases.find(([key]) => key === name))
mkdirSync(output, { recursive: true })

async function checkGeometry(page, button, size) {
  const navigation = page
    .getByRole('navigation')
    .filter({ has: page.getByRole('combobox') })
  const frame = await navigation.boundingBox()
  const box = await button.boundingBox()
  const select = await navigation.getByRole('combobox').boundingBox()
  assert.equal(box.height, 48)
  assert(box.width >= 48)
  assertInside(
    await button.getByText(/^Command/).boundingBox(),
    box,
    'Whole label fits touch target',
  )
  assertInside(
    await button.getByAltText('', { exact: true }).boundingBox(),
    box,
    'Whole icon fits touch target',
  )
  assert(
    box.x >= select.x + select.width - 1,
    'Commander does not overlap section selector',
  )
  assertInside(
    box,
    { ...frame, y: box.y, height: box.height },
    'Commander stays in the hero navigation',
  )
  assertInside(box, { x: 0, y: 0, ...size }, 'Commander stays on screen')
}

async function reviewAccess({ page, bridge, language, size, picture }) {
  const model = caseState('hero-worn')
  const button = page
    .getByRole('navigation')
    .getByRole('button', { name: /ommand/ })
  const fallback = button.getByAltText('', { exact: true })
  await bridge.replace(model)
  await button.waitFor()
  assert.equal((await button.innerText()).trim(), labels[language])
  assert(
    await fallback.isVisible(),
    'Fallback stays visible before native atlas',
  )
  await expectClass(button, 'MuiButton-root', 'Commander uses the MUI Button')
  await checkGeometry(page, button, size)
  await page.screenshot({ path: path.join(output, picture) })
  await page.keyboard.press('F9')
  await fallback.waitFor({ state: 'detached' })
  await bridge.clear()
  await button.tap()
  await bridge.lastCommand([85])
  assert.equal(
    bridge.commands().length,
    1,
    'Single tap retains native commander command 85',
  )
  await bridge.replace(caseState('commander'))
  await page
    .getByRole('dialog')
    .getByRole('combobox', { name: /^(Commander skill|Compétence)/ })
    .waitFor()
  await bridge.replace({ mode: 'map', resources: model.resources, turn: true })
  await page.getByRole('dialog').waitFor({ state: 'hidden' })
  await bridge.replace({
    ...model,
    heroWindow: { ...model.heroWindow, picked: { name: 'Artifact' } },
  })
  await button.waitFor()
  assert(
    await button.isDisabled(),
    'Held artifact preserves native disabled state',
  )
  const { commanderIcon, ...heroWindow } = model.heroWindow
  assert.notEqual(commanderIcon, undefined)
  await bridge.replace({ ...model, heroWindow })
  await button.waitFor({ state: 'detached' })
  assert(
    await page.getByRole('dialog').getByRole('combobox').isVisible(),
    'Heroes without a native commander do not gain a false action',
  )
}

await forEachBrowser(async ({ name, browser }) => {
  for (const language of ['fr', 'en'])
    for (const size of [
      { width: 316, height: 640 },
      { width: 390, height: 844 },
      { width: 716, height: 279 },
    ]) {
      const context = await browser.newContext({
        viewport: size,
        hasTouch: true,
        serviceWorkers: 'block',
        storageState: savedLanguage(language),
      })
      const page = await context.newPage()
      const bridge = await openEngineBridge(page, { markup: nativeAtlas })
      await reviewAccess({
        page,
        bridge,
        language,
        size,
        picture: `${name}-${language}-${size.width}.png`,
      })
      assert.deepEqual(bridge.errors, [])
      await context.close()
    }
  console.log(
    'PASS',
    name,
    'Commander visible/actionable, fallback, native command85 once, disabled/unavailable, FR/EN portrait/landscape',
  )
})
