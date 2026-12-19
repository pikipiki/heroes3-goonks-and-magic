import { chromium, webkit } from 'playwright-core'
import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { silenceTestAudio } from './silent-audio.mjs'

const browserName =
  process.env.TEST_BROWSER === 'webkit' ? 'webkit' : 'chromium'
const language = process.env.UI_LANGUAGE === 'fr' ? 'fr' : 'en'
const origin = process.env.GOONK_TEST_ORIGIN || 'http://127.0.0.1:8993'
const siteRoot = process.env.GOONK_TEST_SITE_ROOT
const output = join(
  process.env.TROOP_DEPLOYMENT_OUTPUT || '/tmp/goonk-troop-deployment-native',
  browserName,
)
await mkdir(output, { recursive: true })
const browser = await (browserName === 'webkit' ? webkit : chromium).launch()
const page = await browser.newPage({
  viewport: { width: 430, height: 873 },
  hasTouch: true,
})
const errors = []
page.on('pageerror', (error) => errors.push(error.message))
const wait = (predicate, parameters) =>
  page.waitForFunction(predicate, parameters, { timeout: 120000 })
const command = (...parameters) =>
  page.evaluate(
    (values) => Module._vcmiMobileCommand(...values),
    [...parameters, ...Array(6 - parameters.length).fill(0)],
  )

async function enterHero() {
  await silenceTestAudio(page)
  await page.addInitScript(
    (locale) => localStorage.setItem('heroes-goonk.language', locale),
    language,
  )
  const manifest = await page.request.get(`${origin}/engine-build.json`)
  assert(manifest.ok())
  if (siteRoot)
    assert.deepEqual(
      await manifest.body(),
      await readFile(join(siteRoot, 'engine-build.json')),
    )
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(`${origin}/?mobile=1`)
  await page.waitForURL(/\/game\.html\?/, { timeout: 240_000 })
  await page.waitForFunction(
    () =>
      window.goonkEngineStartupError ||
      (window.goonkMobileState?.mode === 'menu' &&
        window.goonkSessionRecovery?.phase === 'done'),
    null,
    { timeout: 240_000 },
  )
  const startupError = await page.evaluate(() => window.goonkEngineStartupError)
  assert.ok(!startupError, String(startupError))
  assert.equal(await page.locator('html').getAttribute('lang'), language)
  await command(20, 1)
  await wait(
    () => goonkMobileState.mode === 'lobby' && goonkMobileState.lobbyReady,
  )
  const map = await page.evaluate(() =>
    goonkMobileState.maps.find((candidate) =>
      /003-Goonks-WoG$/.test(candidate.path),
    ),
  )
  assert(map, 'The showcase map is available')
  await page.locator('#mobile-map-select').selectOption(String(map.index), {
    force: true,
  })
  await wait((name) => goonkMobileState.selectedMap === name, map.name)
  await command(22)
  await wait(() => goonkMobileState.mode === 'map' && goonkMobileState.turn)
  if (!(await page.evaluate(() => goonkMobileState.heroId >= 0))) {
    const firstHero = await page.evaluate(
      () => goonkMobileState.heroes[0].index,
    )
    await command(4, firstHero)
    await wait(() => goonkMobileState.heroId >= 0)
  }
  await command(55)
  await wait(
    () => goonkMobileState.mode === 'hero' && goonkMobileState.troopDeployment,
  )
  await page.locator('.hero-equipment-page').waitFor()
  const armyTab = page.locator('[data-hero-tab=army]')
  const tabsSelect = page.locator('.hero-bag-tabs .MuiSelect-select')
  if (await armyTab.isVisible()) await armyTab.tap()
  else if (await tabsSelect.isVisible()) {
    await tabsSelect.tap()
    await page.locator('.MuiMenuItem-root[data-value=army]').tap()
  } else {
    await page.locator('.mobile-top > [data-ui-hero-tabs]').tap()
    await page.locator('[data-ui-hero-tab=army]').tap()
  }
  return manifest.json()
}

try {
  const engine = await enterHero()
  const before = await page.evaluate(() => goonkMobileState.troopDeployment)
  const troop = before.troops.find((unit) => unit.maximum > 0)
  const target = before.targets.find((tile) => tile.available)
  assert(troop && target, 'The hero can deploy a troop on the map')

  const panel = page.locator('.troop-deployment-page')
  const manage = page.locator('[data-hero-manage-troops]')
  const more = page.locator('.hero-army-dock-tools .ui-overflow-trigger')
  const open = async (activation = 'touch') => {
    const activate = (button) =>
      activation === 'touch' ? button.tap() : button.press(activation)
    const usesOverflow = !(await manage.isVisible())
    if (usesOverflow) {
      await more.focus()
      await activate(more)
      await manage.waitFor()
    }
    await activate(manage)
    await page.locator('[data-troop-action=leave]').tap()
    await panel.waitFor()
    return usesOverflow ? more : manage
  }
  assert.equal(await panel.count(), 0)
  await page
    .locator(`[data-army-slot="${troop.slot}"] .hero-army-slot-name`)
    .tap()
  for (const activation of ['touch', 'Enter', 'Space']) {
    const opener = await open(activation)
    assert.equal(
      await panel.locator('[data-deploy-troop]').inputValue(),
      String(troop.slot),
    )
    const back = panel.locator('[data-deploy-back]')
    if (activation === 'touch') await back.tap()
    else await back.press(activation)
    await panel.waitFor({ state: 'detached' })
    await opener.waitFor()
    assert(
      await opener.evaluate((button) => document.activeElement === button),
      'Cancel returns focus to the army action that opened deployment',
    )
    assert.deepEqual(
      await page.evaluate(() => goonkMobileState.troopDeployment),
      before,
    )
  }

  await open()
  await panel.locator(`[data-deploy-direction="${target.direction}"]`).tap()
  await panel.locator('[data-deploy-return]').check()
  await panel.locator('[data-deploy-confirm]').tap()
  await wait(
    (revision) => goonkMobileState.troopDeployment?.revision === revision + 1,
    before.revision,
  )
  await panel.waitFor({ state: 'detached' })
  const after = await page.evaluate(() => goonkMobileState.troopDeployment)
  assert.equal(
    after.troops.find((unit) => unit.slot === troop.slot)?.count ?? 0,
    troop.count - 1,
  )
  assert.equal(
    after.targets.find((tile) => tile.direction === target.direction).available,
    false,
  )
  assert.deepEqual(errors, [])
  await writeFile(
    join(output, 'result.json'),
    JSON.stringify(
      { browserName, language, engine, troop, target, before, after, errors },
      null,
      2,
    ),
  )
  console.log(
    `Native deployment and cancellation passed in ${browserName} (${language})`,
  )
} catch (error) {
  await page.screenshot({ path: join(output, 'failure.png') }).catch(() => {})
  throw error
} finally {
  await browser.close()
}
