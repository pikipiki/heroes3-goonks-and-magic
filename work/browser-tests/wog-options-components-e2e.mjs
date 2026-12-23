import assert from 'node:assert/strict'
import {
  forEachBrowser,
  openEngineBridge,
  savedLanguage,
  visibleBox,
} from './engine-bridge-fixture.mjs'

const reviewIndex = Number(process.env.WOG_REVIEW_INDEX || 16)
const markup = `<style>body{margin:0;background:#241a10;color:#fff0cc;font:16px/1.5 system-ui}canvas#canvas{display:none}#mobile-app{position:fixed;inset:0;overflow:auto;padding:8px;box-sizing:border-box}.lobby-extra-options{max-width:520px;margin:auto}fieldset p{margin:8px 0}fieldset legend{overflow-wrap:anywhere}</style><section id="mobile-app"><div class="lobby-extra-options"></div></section><script type="module">
import"/web/i18n.mjs";import{createWogOptions}from"/web/wog-options.mjs";
let model,busy=false;
const choices=createWogOptions({menu:document,command:(...args)=>reportEngineCall("command",args),onChange:()=>choices.update(model,busy)});
addEventListener("goonk-state",event=>{({busy=false,...model}=event.detail);choices.observe(model);choices.update(model,busy);});
addEventListener("lengthen",event=>{document.querySelector("fieldset:last-child legend").textContent=event.detail;});
addEventListener("inspect",()=>{const app=document.querySelector("#mobile-app"),legend=document.querySelector("fieldset:last-child legend");reportEngineCall("finish",[{
 library:document.querySelectorAll(".wog-rule-choices .MuiRadio-root").length,
 radii:[...new Set([...document.querySelectorAll("fieldset label")].map(label=>getComputedStyle(label).borderRadius))],
 legend:legend.scrollWidth-legend.getBoundingClientRect().width,
 page:app.scrollWidth-app.clientWidth,
}]);});
</script>`
const lobby = (values, patch) => ({
  mode: 'lobby',
  lobbyReady: true,
  wogOptionsEditable: true,
  wogOptions: values,
  ...patch,
})
const unset = Array(reviewIndex + 1).fill(-1)

async function openOptions(browser, language, viewport) {
  const page = await browser.newPage({
    viewport,
    hasTouch: true,
    storageState: savedLanguage(language),
  })
  await page.clock.install()
  const bridge = await openEngineBridge(page, {
    styles: ['ui/components.css', 'wog-options.css'],
    modules: [],
    markup,
  })
  await bridge.replace(lobby(unset))
  const summary = page.getByRole('button', { name: 'Options WoG' })
  await summary.tap()
  const rules = page.getByRole('group')
  const rule = rules.nth(reviewIndex)
  const answer = language === 'fr' ? 'Oui' : 'On'
  await rule.getByRole('radio').first().waitFor()
  return {
    page,
    bridge,
    summary,
    rules,
    rule,
    radio: rule.getByRole('radio', { name: answer, exact: true }),
    choice: rule.getByText(answer, { exact: true }),
  }
}

async function finishOf(bridge) {
  await bridge.emit('inspect')
  return bridge.recorded('finish').at(-1)[0]
}

async function checkSelection({ page, bridge, rules, radio, choice }) {
  const count = (await rules.count()) * 3
  assert.equal(await page.getByRole('radio').count(), count)
  const finish = await finishOf(bridge)
  assert.equal(finish.library, count, 'Every WoG choice is a library radio')
  assert.deepEqual(finish.radii, ['0px'])
  const text = await visibleBox(choice, 'Choice label')
  assert(text.height > 0)
  const target = await visibleBox(radio, 'Choice target')
  assert(target.width >= 48 && target.height >= 48, JSON.stringify(target))
  await choice.tap()
  await bridge.settle()
  assert.deepEqual(bridge.commands(), [[109, reviewIndex, 1]])
  const first = page.getByRole('radio').first()
  assert(await first.isDisabled(), 'A pending choice locks the others')
  const chosen = unset.with(reviewIndex, 1)
  await bridge.replace(lobby(chosen))
  assert(await radio.isChecked())
  assert(await radio.isEnabled())
  await bridge.replace(lobby(chosen, { busy: true }))
  assert(await radio.isDisabled())
}

async function checkStates({ page, bridge, rules, summary }) {
  const legacy = Array(16).fill(-1)
  await bridge.replace(lobby(legacy))
  assert.equal(await rules.count(), 16)
  assert(await rules.last().isVisible())
  await bridge.replace(lobby(legacy, { wogOptionsEditable: false }))
  await summary.waitFor({ state: 'hidden' })
  await bridge.replace(lobby(legacy, { lobbyReady: false }))
  assert(await page.getByRole('radio').first().isDisabled())
  await bridge.replace(lobby(unset))
  const sentence =
    'Réglage de créatures particulièrement long pour une petite largeur '
  await bridge.emit('lengthen', sentence.repeat(5))
  const finish = await finishOf(bridge)
  assert(finish.legend <= 1 && finish.page <= 1, JSON.stringify(finish))
}

async function checkRefusal({ page, bridge, choice }) {
  await choice.scrollIntoViewIfNeeded()
  await choice.tap()
  await bridge.settle()
  await page.clock.runFor(10000)
  await page
    .getByRole('status')
    .filter({ hasText: /Réglage non confirmé/ })
    .waitFor()
  assert.equal(bridge.commands().length, 2)
  assert(await page.getByRole('radio').first().isEnabled())
}

await forEachBrowser(async ({ name, browser }) => {
  for (const language of ['fr', 'en'])
    for (const viewport of [
      { width: 320, height: 568 },
      { width: 430, height: 932 },
      { width: 568, height: 280 },
      { width: 844, height: 390 },
    ]) {
      const scene = await openOptions(browser, language, viewport)
      await checkSelection(scene)
      await checkStates(scene)
      if (language === 'fr' && viewport.width === 320) await checkRefusal(scene)
      assert.deepEqual(scene.bridge.errors, [])
      await scene.page.close()
    }
  console.log(
    'PASS',
    name,
    'WoG radio component: FR/EN, four viewports, legacy choices, pending and error',
  )
})
