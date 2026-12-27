import { MATERIAL_FIXTURE_NODES } from './material-fixture-source.mts'
import assert from 'node:assert/strict'
import { forEachBrowser, openEngineBridge } from './engine-bridge-fixture.mjs'

const sheet = `<style>#mobile-app{display:block;position:fixed;inset:0;container:goonk-viewport/size}.mobile-sheet{position:absolute;inset:0}</style><section id="mobile-app" data-mode="town"></section><script type="module">import{renderPreparedNodes,useScreenComponents}from"/web/ui/material-components.mjs";${MATERIAL_FIXTURE_NODES};const mountFixture=(host,fixture,options)=>renderPreparedNodes(host,materialFixtureNodes(host,fixture),options);const app=document.querySelector("#mobile-app");mountFixture(app,'<section class="mobile-sheet"><header class="sheet-head"><button data-leading aria-label="Menu">☰</button><button data-ui="sheet-back">Back</button><h2>Window title</h2><button data-ui="close-sheet" aria-label="Close">✕</button></header><div class="sheet-body">Content</div></section>');useScreenComponents(app.querySelector(".mobile-sheet"));</script>`

async function checkHeader(page, size) {
  const button = (name) => page.getByRole('button', { name, exact: true })
  const marked = []
  for (const name of ['Menu', 'Back', 'Close']) {
    const classes = (await button(name).getAttribute('class')) ?? ''
    if (classes.split(/\s+/).includes('ui-header-close-control'))
      marked.push(name)
  }
  await page.setViewportSize(size)
  await button('Close').tap({ trial: true })
  assert.deepEqual(
    marked,
    ['Close'],
    'Only the identified close receives the marker, never the menu nor Back',
  )
  assert.equal(
    await button('Close').getAttribute('data-ui-header-close'),
    null,
    'Native close does not acquire synthetic delegation semantics',
  )
  const menu = await button('Menu').boundingBox()
  const title = await page
    .getByRole('heading', { name: 'Window title' })
    .boundingBox()
  const exit = await button('Close').boundingBox()
  assert(
    menu.x < title.x && title.x + title.width <= exit.x + 1,
    'Leading icon, title and close retain their order',
  )
  assert(
    exit.x + exit.width <= size.width + 1 && exit.y >= 0,
    'Close remains inside viewport',
  )
}

await forEachBrowser(async ({ name, browser }) => {
  const page = await browser.newPage({ hasTouch: true })
  const bridge = await openEngineBridge(page, {
    styles: ['mobile.css', 'h3-theme.css'],
    modules: [],
    markup: sheet,
  })
  await page.getByRole('heading', { name: 'Window title' }).waitFor()
  for (const size of [
    { width: 320, height: 568 },
    { width: 390, height: 844 },
    { width: 716, height: 279 },
    { width: 844, height: 390 },
  ])
    await checkHeader(page, size)
  assert.deepEqual(bridge.errors, [])
  console.log(
    'PASS',
    name,
    'dedicated close marker preserves menu/back semantics and header order',
  )
})
