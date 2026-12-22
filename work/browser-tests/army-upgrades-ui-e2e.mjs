import assert from 'node:assert/strict'
import {
  assertInside,
  forEachBrowser,
  openEngineBridge,
  savedLanguage,
} from './engine-bridge-fixture.mjs'

const styles = [
  'mobile',
  'h3-theme',
  'mobile-upgrade',
  'progression',
  'mobile-review',
  'mobile-refinement',
  'mobile-followup',
  'mobile-compact',
].map((name) => name + '.css')
const markup = `<style>#mobile-app{position:fixed;inset:0;container-type:size;container-name:goonk-viewport}</style><div id="mobile-app" data-mode="town" data-sheet="army"><main class="mobile-sheet"><header class="sheet-head"><h2>Organize armies</h2></header><div class="sheet-body"></div></main></div>
<script type="module">
import"/web/i18n.mjs";import{renderArmyPanel}from"/web/army-panel.mjs";import{createArmyUpgrades}from"/web/army-upgrades.mjs";
document.documentElement.classList.add("goonk-mobile");
const root=document.querySelector("#mobile-app"),slots=[{id:1,name:"Base",count:5}];
const upgrades=createArmyUpgrades({root,command:(...args)=>reportEngineCall("command",args)});
renderArmyPanel({body:root.querySelector(".sheet-body"),armies:[{id:1,name:"Garrison",slots},{id:2,name:"Hero",slots}],showVisitorPlaceholder:true,onBack(){},onTransferAll(){},onUpgradeAll:id=>upgrades.show(id)});
addEventListener("goonk-state",event=>upgrades.update(event.detail));
</script>`
const words = {
  fr: {
    garrison: 'Garnison',
    all: 'Tout améliorer',
    confirm: /^Confirmer/,
    cancel: /^(Annuler|Fermer)/,
    close: 'Fermer',
    changed: /changé/,
    reason: /château|évolution/,
  },
  en: {
    garrison: 'Garrison',
    all: 'Upgrade all',
    confirm: /^Confirm/,
    cancel: /^(Cancel|Close)/,
    close: 'Close',
    changed: /changed/,
    reason: /town|evolution/,
  },
}
const controlSizes = [
  { width: 360, height: 659 },
  { width: 716, height: 279 },
  { width: 430, height: 873 },
]
const quoteSizes = [
  { width: 360, height: 640 },
  { width: 716, height: 335 },
  { width: 430, height: 873 },
]
const cost = (gold) => [0, 0, 0, 0, 0, 0, gold]
const town = (armyUpgradeQuote, gold = 9999999) => ({
  mode: 'town',
  turn: true,
  resources: cost(gold),
  armyUpgradeQuote,
})
const ready = {
  armyId: 1,
  hash: 51,
  status: 'ready',
  units: [{ fromName: 'Base', name: 'Final', count: 5 }],
  cost: cost(300),
}
const changed = { ...ready, hash: 52, status: 'changed', cost: cost(400) }

async function checkControls(page, text, picture) {
  for (const size of controlSizes) {
    await page.setViewportSize(size)
    for (const army of [text.garrison, 'Hero']) {
      const region = page.getByRole('region', { name: army })
      const frame = await region.boundingBox()
      const slot = (index) =>
        region.getByRole('button', {
          name: new RegExp(`^${army}, (slot|emplacement) ${index} :`),
        })
      const upgrade = region.getByRole('button', { name: text.all })
      assert.equal(await upgrade.count(), 1)
      const boxes = []
      for (let index = 1; index <= 7; index += 1)
        boxes.push(await slot(index).boundingBox())
      const button = await upgrade.boundingBox()
      const last = boxes.at(-1)
      const message = JSON.stringify({ size, army, frame, boxes, button })
      assert(
        boxes.every(
          (box) =>
            box.y >= frame.y - 1 &&
            box.y + box.height <= frame.y + frame.height + 1,
        ),
        message,
      )
      for (const key of ['y', 'width', 'height'])
        assert(Math.abs(button[key] - last[key]) <= 1, `${key} ${message}`)
      assert(button.x >= last.x + last.width, message)
    }
    await page.screenshot({
      path: `/tmp/army-button-255-${picture}-${size.width}.png`,
    })
  }
}

async function checkQuotes({ page, bridge, text, picture }) {
  const dialog = page.getByRole('dialog', { name: text.all })
  const confirm = dialog.getByRole('button', { name: text.confirm })
  const cancel = dialog.getByRole('button', { name: text.cancel }).last()
  const open = page
    .getByRole('region', { name: text.garrison })
    .getByRole('button', { name: text.all })
  await open.click()
  await bridge.lastCommand([121, 1])
  assert.equal(bridge.commands().length, 1)
  assert(await confirm.isDisabled())
  await bridge.replace(town(ready))
  await dialog.getByText('Base × 5').waitFor()
  await dialog.getByText('→ Final × 5').waitFor()
  assert(await confirm.isEnabled())
  await cancel.click()
  await dialog.waitFor({ state: 'hidden' })
  await bridge.settle()
  assert.equal(bridge.commands().length, 1, 'Cancel spends nothing')
  assert.equal(await page.getByRole('dialog').getAttribute('inert'), null)
  await open.click()
  await bridge.replace(town(ready))
  await confirm.click()
  await bridge.lastCommand([122, 1, 51])
  await bridge.replace(town(changed))
  await dialog.getByRole('status').filter({ hasText: text.changed }).waitFor()
  assert(await confirm.isEnabled())
  for (const size of quoteSizes) {
    await page.setViewportSize(size)
    await bridge.settle()
    await page.screenshot({
      path: `/tmp/goonk242-upgrade-${picture}-${size.width}.png`,
    })
    for (const control of [confirm, cancel])
      assertInside(
        await control.boundingBox(),
        { x: 0, y: 0, ...size },
        'Upgrade actions stay visible',
      )
  }
  await bridge.replace(town(changed, 399))
  assert(
    await confirm.isDisabled(),
    'An unaffordable upgrade cannot be confirmed',
  )
  await cancel.click()
  await dialog.waitFor({ state: 'hidden' })
}

async function checkRefusal({ page, bridge, text }, unavailableReason) {
  const dialog = page.getByRole('dialog', { name: text.all })
  await page
    .getByRole('region', { name: text.garrison })
    .getByRole('button', { name: text.all })
    .click()
  await bridge.replace(
    town({
      armyId: 1,
      hash: 60,
      status: 'ready',
      units: [],
      cost: [],
      unavailableReason,
    }),
  )
  assert.match(await dialog.getByRole('status').innerText(), text.reason)
  assert.equal(
    await dialog.getByRole('button', { name: text.confirm }).count(),
    0,
  )
  const close = dialog.getByRole('button', { name: text.close, exact: true })
  assert.equal(await close.count(), 1)
  for (const size of controlSizes.slice(0, 2)) {
    await page.setViewportSize(size)
    assertInside(
      await close.boundingBox(),
      { x: 0, y: 0, ...size },
      'Error Return stays visible',
    )
  }
  await close.click()
  await dialog.waitFor({ state: 'hidden' })
}

await forEachBrowser(async ({ name, browser }) => {
  for (const language of ['en', 'fr']) {
    const context = await browser.newContext({
      viewport: controlSizes[2],
      hasTouch: true,
      storageState: savedLanguage(language),
    })
    const page = await context.newPage()
    const bridge = await openEngineBridge(page, { styles, modules: [], markup })
    const text = words[language]
    const journey = { page, bridge, text, picture: `${name}-${language}` }
    await bridge.replace(town())
    await checkControls(page, text, journey.picture)
    await checkQuotes(journey)
    for (const reason of [
      'noTown',
      'wrongTown',
      'requiredBuilding',
      'noEvolution',
    ])
      await checkRefusal(journey, reason)
    assert.deepEqual(bridge.errors, [])
    await context.close()
    console.log(
      'PASS',
      name,
      language,
      'bulk controls, cancellation, stale quote, affordability and portrait/landscape',
    )
  }
})
