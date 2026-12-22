import assert from 'node:assert/strict'
import {
  inEachBrowser,
  openPageBridge,
  playerLanguage,
  untilAccepted,
  visibleBox,
} from './page-bridge-fixture.mjs'

const styles = [
  'mobile.css',
  'h3-theme.css',
  'mobile-upgrade.css',
  'progression.css',
  'mobile-review.css',
  'mobile-refinement.css',
  'mobile-followup.css',
  'mobile-compact.css',
]
const markup = `<style>#mobile-app{position:fixed;inset:0;container-type:size;container-name:goonk-viewport}canvas#canvas{display:none}</style><div id="mobile-app" data-mode="town" data-sheet="army"><main class="mobile-sheet"><header class="sheet-head"><h2>Organize armies</h2></header><div class="sheet-body"></div></main></div><script type="module">
import"/web/i18n.mjs";import{renderArmyPanel}from"/web/army-panel.mjs";import{createArmyUpgrades}from"/web/army-upgrades.mjs";
document.documentElement.classList.add("goonk-mobile");
const root=document.querySelector("#mobile-app"),slots=[{id:1,name:"Base",count:5}];
const upgrades=createArmyUpgrades({root,command:(...args)=>reportPageCall("command",args)});
addEventListener("goonk-state",event=>upgrades.update(event.detail));
addEventListener("show",event=>upgrades.show(event.detail));
renderArmyPanel({body:document.querySelector(".sheet-body"),armies:[{id:1,name:"Garrison",slots},{id:2,name:"Hero",slots}],showVisitorPlaceholder:true,onBack:()=>{},onTransferAll:()=>{},onUpgradeAll:id=>upgrades.show(id)});
</script>`
const wording = {
  fr: {
    garrison: 'Garnison',
    upgrade: 'Tout améliorer',
    confirm: 'Confirmer les améliorations',
    close: 'Fermer',
    changed: /changé/,
    reason: /château|évolution/,
  },
  en: {
    garrison: 'Garrison',
    upgrade: 'Upgrade all',
    confirm: 'Confirm upgrades',
    close: 'Close',
    changed: /changed/,
    reason: /town|evolution/,
  },
}
const treasury = (gold) => ({
  mode: 'town',
  turn: true,
  resources: [0, 0, 0, 0, 0, 0, gold],
})
const quoteOf = (hash, gold, status = 'ready') => ({
  armyId: 1,
  hash,
  status,
  units: [{ fromName: 'Base', name: 'Final', count: 5 }],
  cost: [0, 0, 0, 0, 0, 0, gold],
})

async function openScreen(browser, language) {
  const page = await browser.newPage({
    viewport: { width: 430, height: 873 },
    hasTouch: true,
    storageState: playerLanguage(language),
  })
  const bridge = await openPageBridge(page, { styles, modules: [], markup })
  await bridge.state(treasury(9999999))
  const text = wording[language]
  const sheet = page.getByRole('dialog', { name: text.upgrade })
  return {
    page,
    bridge,
    text,
    sheet,
    region: (name) => page.getByRole('region', { name, exact: true }),
    confirm: sheet.getByRole('button', { name: text.confirm }),
    close: sheet.getByRole('button', { name: text.close, exact: true }),
  }
}

async function checkUpgradeButtons({ page, region, text }) {
  for (const size of [
    { width: 360, height: 659 },
    { width: 716, height: 279 },
    { width: 430, height: 873 },
  ]) {
    await page.setViewportSize(size)
    for (const name of [text.garrison, 'Hero']) {
      const army = region(name)
      const box = await visibleBox(army, `${name} is shown`)
      const slots = []
      for (let index = 1; index <= 7; index += 1)
        slots.push(
          await visibleBox(
            army.getByRole('button', {
              name: new RegExp(`^${name}, (slot|emplacement) ${index} :`),
            }),
            `${name} slot ${index}`,
          ),
        )
      const button = army.getByRole('button', { name: text.upgrade })
      assert.equal(await button.count(), 1)
      const upgrade = await visibleBox(button, 'Upgrade button is shown')
      const last = slots.at(-1)
      const message = JSON.stringify({ size, name, box, slots, upgrade })
      assert(
        slots.every(
          (slot) => slot.y >= box.y - 1 && slot.bottom <= box.bottom + 1,
        ),
        message,
      )
      for (const key of ['y', 'width', 'height'])
        assert(Math.abs(upgrade[key] - last[key]) <= 1, `${key} ${message}`)
      assert(upgrade.x >= last.right, message)
    }
  }
}

async function assertInside(locator, size, message) {
  await untilAccepted(
    () => visibleBox(locator, message),
    (box) =>
      box.x >= 0 &&
      box.y >= 0 &&
      box.right <= size.width + 1 &&
      box.bottom <= size.height + 1,
    message,
  )
}

async function checkQuotes({
  page,
  bridge,
  region,
  text,
  sheet,
  confirm,
  close,
}) {
  const upgrade = region(text.garrison).getByRole('button', {
    name: text.upgrade,
  })
  await upgrade.click()
  await sheet.waitFor()
  await bridge.settle()
  assert.deepEqual(bridge.commands(), [[121, 1]])
  assert(await confirm.isDisabled())
  await bridge.state({
    ...treasury(9999999),
    armyUpgradeQuote: quoteOf(51, 300),
  })
  await untilAccepted(
    async () => (await sheet.getByRole('article').innerText()).trim(),
    (value) => value === 'Base × 5\n→ Final × 5',
    'The quoted evolution',
  )
  await close.click()
  await sheet.waitFor({ state: 'detached' })
  await bridge.settle()
  assert.deepEqual(bridge.commands(), [[121, 1]], 'Cancel spends nothing')
  await upgrade.click()
  await bridge.state({
    ...treasury(9999999),
    armyUpgradeQuote: quoteOf(51, 300),
  })
  await confirm.click()
  await bridge.settle()
  assert.deepEqual(bridge.commands().at(-1), [122, 1, 51])
  const changed = quoteOf(52, 400, 'changed')
  await bridge.state({ ...treasury(9999999), armyUpgradeQuote: changed })
  await sheet.getByRole('status').filter({ hasText: text.changed }).waitFor()
  assert(await confirm.isEnabled())
  for (const size of [
    { width: 360, height: 640 },
    { width: 716, height: 335 },
    { width: 430, height: 873 },
  ]) {
    await page.setViewportSize(size)
    await assertInside(confirm, size, 'Confirm stays visible')
    await assertInside(close, size, 'Cancel stays visible')
  }
  await bridge.state({ ...treasury(399), armyUpgradeQuote: changed })
  assert(await confirm.isDisabled())
  await close.click()
}

async function checkUnavailable({ page, bridge, text, sheet, confirm, close }) {
  for (const unavailableReason of [
    'noTown',
    'wrongTown',
    'requiredBuilding',
    'noEvolution',
  ]) {
    await bridge.emit('show', 1)
    await bridge.state({
      ...treasury(9999999),
      armyUpgradeQuote: {
        ...quoteOf(60, 0),
        units: [],
        cost: [],
        unavailableReason,
      },
    })
    await close.waitFor()
    assert.match(await sheet.getByRole('status').innerText(), text.reason)
    assert.equal(await confirm.count(), 0)
    for (const size of [
      { width: 360, height: 659 },
      { width: 716, height: 279 },
    ]) {
      await page.setViewportSize(size)
      await assertInside(close, size, 'Error Return stays visible')
    }
    await close.click()
  }
}

await inEachBrowser(async ({ name, browser }) => {
  for (const language of ['en', 'fr']) {
    const screen = await openScreen(browser, language)
    await checkUpgradeButtons(screen)
    await checkQuotes(screen)
    await checkUnavailable(screen)
    assert.deepEqual(screen.bridge.errors, [])
    await screen.page.close()
    console.log(
      'PASS',
      name,
      language,
      'bulk controls, cancellation, stale quote, affordability and portrait/landscape',
    )
  }
})
