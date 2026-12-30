import { MATERIAL_FIXTURE_NODES } from './material-fixture-source.mts'
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import {
  expectClass,
  forEachBrowser,
  openEngineBridge,
  savedLanguage,
} from './engine-bridge-fixture.mjs'

import type {
  ExchangeCycle,
  ExchangeResult,
} from './map-exchange-overflow-e2e.types.mts'

const exchangeLabel: Record<string, string> = { fr: 'Échanger', en: 'Exchange' }
const overrides = process.env.TEST_CONTROLS
  ? { 'ui/controls.mjs': process.env.TEST_CONTROLS }
  : {}
const results: ExchangeResult[] = []
const markup = (label: string): string =>
  `<style>html,body{margin:0;background:#241a10}#mobile-app{position:fixed;inset:0;container:goonk-viewport/size}.mobile-nav{position:absolute;bottom:8px;left:8px;right:8px;display:flex;gap:8px}.ui-map-compact{left:auto;width:280px}</style><div id="mobile-app" data-mode="map"><nav class="mobile-nav"></nav></div><script type="module">import{renderPreparedNodes}from"/web/ui/material-components.mjs";${MATERIAL_FIXTURE_NODES};const mountFixture=(host,fixture,options)=>renderPreparedNodes(host,materialFixtureNodes(host,fixture),options);import{useNavigation}from"/web/ui/controls.mjs";const nav=document.querySelector("nav");nav.addEventListener("click",event=>{const action=event.target.closest("[data-ui]");if(action)reportEngineCall("press",[action.dataset.ui]);});addEventListener("dock",event=>{const{exchange,refreshes}=event.detail;if(exchange!==undefined)mountFixture(nav,'<button data-ui="move" class="primary">Move</button><button data-ui="heroes">Troops</button><button data-ui="towns">Towns</button>'+(exchange?'<button data-ui="hero-exchange" class="primary">${label}</button>':'')+'<button data-ui="endturn">End turn</button>');for(let count=0;count<refreshes;count+=1)useNavigation(nav);});</script>`

async function runCycle({
  page,
  bridge,
  label,
  cycle,
}: ExchangeCycle): Promise<void> {
  const more = page
    .getByRole('navigation')
    .getByRole('button', { name: /^(More actions|Autres actions|Plus)/ })
  const menu = page.getByRole('menu')
  const exchange = menu.getByRole('menuitem', { name: label, exact: true })
  const visible = page
    .getByText(label, { exact: true })
    .filter({ visible: true })
  await bridge.replace({ exchange: true, refreshes: 13 })
  await more.waitFor()
  assert.equal(await more.count(), 1, 'One shared More control')
  assert.equal(
    await visible.count(),
    0,
    'Dynamic exchange remains inside closed More after repeated snapshots',
  )
  const before = await more.boundingBox()

  if (before === null) {
    throw new Error('Missing overflow menu bounds')
  }

  await more.tap()
  await exchange.waitFor()
  await expectClass(menu, 'MuiMenu-list', 'Actual MUI Menu')
  await bridge.replace({ refreshes: 4 })
  assert(
    await exchange.isVisible(),
    'Refresh does not close or eject the live action',
  )
  await exchange.tap()
  await menu.waitFor({ state: 'hidden' })
  await bridge.settle()
  assert.deepEqual(
    bridge.recorded('press'),
    Array(cycle).fill(['hero-exchange']),
    'Original command fires exactly once',
  )
  const after = await more.boundingBox()

  if (after === null) {
    throw new Error('Missing overflow menu bounds')
  }

  assert(
    Math.abs(before.x - after.x) <= 1 && Math.abs(before.y - after.y) <= 1,
    'Action does not shift dock',
  )
  await bridge.replace({ exchange: false, refreshes: 1 })
  assert.equal(
    await page.getByText(label, { exact: true }).count(),
    0,
    'Disappearing native availability removes stale action',
  )
}

await forEachBrowser(async ({ name: kind, browser }) => {
  for (const language of ['fr', 'en'])
    for (const viewport of [
      { width: 390, height: 844 },
      { width: 716, height: 279 },
    ]) {
      const context = await browser.newContext({
        viewport,
        hasTouch: true,
        storageState: savedLanguage(language),
      })
      const page = await context.newPage()
      const label = exchangeLabel[language]

      if (label === undefined) {
        throw new Error('Missing exchange label')
      }

      const bridge = await openEngineBridge(page, {
        styles: ['ui/components.css'],
        modules: [],
        eventName: 'dock',
        markup: markup(label),
        overrides,
      })
      await bridge.replace({ exchange: false, refreshes: 1 })
      assert.equal(await page.getByText(label, { exact: true }).count(), 0)
      for (let cycle = 1; cycle <= 3; cycle += 1)
        await runCycle({ page, bridge, label, cycle })
      assert.deepEqual(bridge.errors, [])
      results.push({ kind, language, viewport, cycles: 3 })
      await context.close()
    }
})
writeFileSync(
  process.env.TEST_REPORT || '/tmp/map-exchange-overflow-result.json',
  JSON.stringify(results, null, 2),
)
console.log(
  'PASS',
  results.length,
  'map exchange cases, repeated refresh, dynamic availability, MUI Menu, one delegated command',
)
