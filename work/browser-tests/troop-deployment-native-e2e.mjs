import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { expect } from '../../tests/quality/node_modules/playwright/test.mjs'
import {
  beginAdventure,
  openLobby,
  openNativeJourney,
  selectScenario,
} from './native-journey.mjs'
import {
  openHeroSheet,
  selectHeroSection,
  selectTroop,
} from './native-hero-sheet.mjs'

const browserName =
  process.env.TEST_BROWSER === 'webkit' ? 'webkit' : 'chromium'
const language = process.env.UI_LANGUAGE === 'fr' ? 'fr' : 'en'
const origin = process.env.GOONK_TEST_ORIGIN || 'http://127.0.0.1:8993'
const siteRoot = process.env.GOONK_TEST_SITE_ROOT
const output = join(
  process.env.TROOP_DEPLOYMENT_OUTPUT || '/tmp/goonk-troop-deployment-native',
  browserName,
)
const words = {
  en: {
    more: 'More actions',
    manage: 'Manage troop',
    leave: /^Leave on the map/,
    panel: 'Leave troops',
    troop: 'Troop',
    quantity: 'Quantity',
    reclaim: 'Allow me to take these troops back for free',
    confirm: 'Leave troops here',
    back: '← Back to hero',
  },
  fr: {
    more: /^(?:Autres actions|Plus d’actions)$/u,
    manage: 'Gérer la troupe',
    leave: /^Laisser sur la carte/,
    panel: 'Laisser une troupe',
    troop: 'Troupe',
    quantity: 'Quantité',
    reclaim: 'Me permettre de récupérer cette troupe gratuitement',
    confirm: 'Laisser la troupe ici',
    back: '← Retour au héros',
  },
}[language]

async function readEngineBuild() {
  const manifest = await fetch(`${origin}/engine-build.json`)
  assert(manifest.ok)
  const bytes = Buffer.from(await manifest.arrayBuffer())
  if (siteRoot)
    assert.deepEqual(bytes, await readFile(join(siteRoot, 'engine-build.json')))
  return JSON.parse(bytes.toString())
}

async function enterHero(journey) {
  const { engine } = journey
  const { maps } = await openLobby(journey)
  const showcase = maps.find(({ path }) => /003-Goonks-WoG$/.test(path))
  assert(showcase, 'The showcase map is available')
  await selectScenario(journey, showcase.name)
  await beginAdventure(journey)
  await openHeroSheet(journey, language)
  await selectHeroSection(journey, language, 'army')
  const { troopDeployment } = await engine.until(
    (state) => state.troopDeployment?.troops?.length > 0,
    'The engine lists the troops the hero can leave',
  )
  return troopDeployment
}

const deploymentPanel = ({ page }) =>
  page.getByRole('dialog', { name: words.panel, exact: true })

async function openDeployment(journey, activate) {
  const { page } = journey
  await activate(page.getByRole('button', { name: words.more }))
  await activate(page.getByRole('menuitem', { name: words.manage }))
  await page.getByRole('button', { name: words.leave }).tap()
  const panel = deploymentPanel(journey)
  await panel.waitFor()
  return panel
}

const touch = (control) => control.tap()
const activations = [
  touch,
  (control) => control.press('Enter'),
  (control) => control.press('Space'),
]

async function cancelDeployment(journey, troop, before, activate) {
  const { page, engine } = journey
  const panel = await openDeployment(journey, activate)
  await expect(panel.getByRole('combobox', { name: words.troop })).toHaveText(
    `${troop.name} × ${troop.count}`,
  )
  await activate(panel.getByRole('button', { name: words.back }))
  await panel.waitFor({ state: 'detached' })
  await expect(
    page.getByRole('button', { name: words.more }),
    'Cancel returns focus to the army action that opened deployment',
  ).toBeFocused()
  assert.deepEqual(engine.current().troopDeployment, before)
}

async function deployOneCreature(journey, { troop, target, before }) {
  const panel = await openDeployment(journey, touch)
  const slider = panel.getByRole('slider', {
    name: words.quantity,
    exact: true,
  })
  const quantity = panel.getByRole('spinbutton', { name: words.quantity })
  await slider.press('End')
  await expect(quantity).toHaveValue(String(troop.maximum))
  await slider.press('Home')
  await expect(quantity).toHaveValue('1')
  await panel
    .getByRole('button', { name: new RegExp(`· ${target.x}, ${target.y}$`) })
    .tap()
  await panel.getByRole('checkbox', { name: words.reclaim }).check()
  await panel.getByRole('button', { name: words.confirm }).tap()
  const { troopDeployment: after } = await journey.engine.until(
    ({ troopDeployment }) => troopDeployment?.revision === before.revision + 1,
    'The engine leaves the troop on the map',
  )
  await panel.waitFor({ state: 'detached' })
  assert.equal(
    after.troops.find((unit) => unit.slot === troop.slot)?.count ?? 0,
    troop.count - 1,
  )
  assert.equal(
    after.targets.find((tile) => tile.direction === target.direction).available,
    false,
  )
  return after
}

await mkdir(output, { recursive: true })
const engineBuild = await readEngineBuild()
const journey = await openNativeJourney({
  origin,
  browserName,
  language,
  viewport: { width: 430, height: 873 },
  prepare: (page) => page.emulateMedia({ reducedMotion: 'reduce' }),
})
try {
  const before = await enterHero(journey)
  const troop = before.troops.find((unit) => unit.maximum > 1)
  const target = before.targets.find((tile) => tile.available)
  assert(troop && target, 'The hero can deploy a troop on the map')
  assert.equal(await deploymentPanel(journey).count(), 0)
  await selectTroop(journey, troop)
  for (const activate of activations)
    await cancelDeployment(journey, troop, before, activate)
  const after = await deployOneCreature(journey, { troop, target, before })
  assert.deepEqual(journey.errors, [])
  await writeFile(
    join(output, 'result.json'),
    JSON.stringify(
      {
        browserName,
        language,
        engine: engineBuild,
        troop,
        target,
        before,
        after,
        errors: journey.errors,
      },
      null,
      2,
    ),
  )
  console.log(
    `Native deployment and cancellation passed in ${browserName} (${language})`,
  )
} catch (error) {
  await journey.page.screenshot({ path: join(output, 'failure.png') })
  throw error
} finally {
  await journey.close()
}
