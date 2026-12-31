import assert from 'node:assert/strict'
import {
  forEachBrowser,
  openEngineBridge,
  savedLanguage,
  eventually,
} from './engine-bridge-fixture.mjs'
import type { Browser, Locator, Page } from 'playwright'
import type { EngineBridge, SurfaceSnapshot } from './engine-bridge-fixture.mjs'
interface Viewport {
  width: number
  height: number
}
interface Scene {
  page: Page
  bridge: EngineBridge
  root: Locator
  viewport: Viewport
  kind: string
}

const viewports: readonly Viewport[] = [
  { width: 320, height: 568 },
  { width: 360, height: 659 },
  { width: 430, height: 932 },
  { width: 568, height: 320 },
  { width: 716, height: 279 },
  { width: 844, height: 390 },
]
const storageLabels = {
  clear: /^(Libérer l’espace du jeu|Free up game storage)$/,
  confirm: /^(Oui, supprimer les fichiers du jeu|Yes, delete game files)$/,
  cancel: /^(Annuler|Cancel)$/,
}
const frame =
  '<style>html,body{margin:0;width:100%;height:100%}body{padding:16px;box-sizing:border-box}canvas#canvas{display:none}</style>'
const inspector = `addEventListener("inspect",()=>{const root=[...document.querySelectorAll("#storage-manager,dialog[open]")].at(-1),box=node=>{const {x,y,right,bottom}=node.getBoundingClientRect();return{x,y,right,bottom};},part=name=>root.querySelector(":scope>.ui-screen-"+name);
 reportEngineCall("surface",[{controls:[...root.querySelectorAll(":scope>.ui-screen-header button,:scope>.ui-action-dock :is(button,a)")].filter(node=>node.checkVisibility()).map(box),header:box(part("header")),content:box(part("content")),wide:root.scrollWidth-root.clientWidth,tall:root.scrollHeight-root.clientHeight,phase:window.goonkSessionRecovery?.phase}]);});`
const surfaces: Record<string, string> = {
  storage: `${frame}<link rel="stylesheet" href="/web/storage.css"><main id="storage-manager"></main><script type="module">import"/web/i18n.mjs";await import("/web/storage-page.mjs");${inspector}</script>`,
  session: `${frame}<script type="module">import"/web/i18n.mjs";window.Module={FS:{readdir:()=>["test.vsgm1"],stat:()=>({size:10,mtime:10})},_vcmiMobileCommand(){}};await import("/web/session-recovery.mjs");dispatchEvent(new CustomEvent("goonk-state",{detail:{mode:"menu"}}));${inspector}</script>`,
  media: `${frame}<script type="module">import"/web/i18n.mjs";const {campaignMediaPicture}=await import("/web/campaign-media.mjs"),{campaignMedia}=await import("/web/campaign-media-data.mjs");document.body.append(campaignMediaPicture({mediaKey:Object.keys(campaignMedia)[0]}));${inspector}</script>`,
}

async function surfaceOf(bridge: EngineBridge): Promise<SurfaceSnapshot> {
  await bridge.emit('inspect')

  const latest = bridge.recorded('surface').at(-1)
  if (latest === undefined) {
    throw new Error('Missing surface report')
  }

  return latest[0]
}

async function checkSurface({
  bridge,
  viewport,
  kind,
}: {
  bridge: EngineBridge
  viewport: Viewport
  kind: string
}): Promise<void> {
  const { controls, header, content, wide, tall } = await surfaceOf(bridge)
  assert(kind === 'storage' || controls.length > 0, 'The surface has actions')
  for (const box of controls)
    assert(
      box.right - box.x >= 48 &&
        box.bottom - box.y >= 48 &&
        box.x >= 0 &&
        box.y >= 0 &&
        box.right <= viewport.width + 1 &&
        box.bottom <= viewport.height + 1,
      JSON.stringify({ viewport, box }),
    )

  if (viewport.width > viewport.height)
    assert(header.x >= content.right - 1, 'Title belongs in right rail')
  else assert(header.bottom <= content.y + 1, 'Title above content')

  assert(wide <= 1 && tall <= 1, 'Only inner content scrolls')
}

const dismissals: Record<string, (scene: Scene) => Promise<void>> = {
  async media({ page, root }) {
    await root.getByRole('button', { name: /^(Fermer|Close)$/ }).click()
    await root.waitFor({ state: 'detached' })
    assert.equal(await page.getByRole('dialog').count(), 0)
  },
  async session({ bridge, root }) {
    await root.getByRole('button').last().click()
    await eventually(
      () => surfaceOf(bridge),
      ({ phase }) => phase === 'returning',
      'The recovery returns to the game',
    )
  },
  async storage({ page, root }) {
    const clear = root.getByRole('button', { name: storageLabels.clear })
    await clear.waitFor()
    if (!(await clear.isEnabled())) return

    await clear.click()
    const confirm = root.getByRole('button', { name: storageLabels.confirm })
    await confirm.waitFor()
    await root.getByRole('button', { name: storageLabels.cancel }).click()
    await confirm.waitFor({ state: 'hidden' })
    assert(await page.getByRole('main').isVisible())
  },
}

async function openSurface(
  browser: Browser,
  {
    language,
    viewport,
    kind,
  }: { language: string; viewport: Viewport; kind: string },
): Promise<Scene> {
  const page = await browser.newPage({
    viewport,
    hasTouch: true,
    storageState: savedLanguage(language),
  })
  if (surfaces[kind] === undefined) {
    throw new Error('Missing surface')
  }

  const bridge = await openEngineBridge(page, {
    styles: ['mobile.css', 'mobile-compact.css', 'session-recovery.css'],
    modules: [],
    markup: surfaces[kind],
  })
  if (kind === 'media')
    await page
      .getByRole('button', { name: /^(Agrandir l’image|Enlarge image)$/ })
      .click()

  const root = page.getByRole(kind === 'storage' ? 'main' : 'dialog')
  await root.getByRole('button').first().waitFor()

  return { page, bridge, root, viewport, kind }
}

await forEachBrowser(async ({ name, browser }) => {
  for (const language of ['en', 'fr'])
    for (const viewport of viewports)
      for (const kind of Object.keys(surfaces)) {
        const scene = await openSurface(browser, { language, viewport, kind })
        await checkSurface(scene)
        if (dismissals[kind] === undefined) {
          throw new Error('Missing dismissal')
        }

        await dismissals[kind](scene)
        assert.deepEqual(scene.bridge.errors, [])
        await scene.page.close()
      }

  console.log(
    'PASS',
    name,
    'standalone storage, recovery and campaign media, FR/EN, six phone viewports, reachable actions and scrolling content',
  )
})
