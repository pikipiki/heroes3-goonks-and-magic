import assert from 'node:assert/strict'
import filesystem from 'node:fs'
import { expect } from '../../tests/quality/node_modules/playwright/test.mjs'
import { creatureTownFixture } from './creature-town-fixture.mjs'
import {
  chooseAction,
  openNativeJourney,
  startScenario,
} from './native-journey.mjs'

const language = process.env.TEST_LANGUAGE === 'en' ? 'en' : 'fr'
const kind = process.env.TEST_BROWSER || 'chromium'
const out =
  process.env.REVIEW_OUTPUT || `/tmp/goonk-town-navigation-${language}-${kind}`
const words = {
  en: {
    towns: 'Towns',
    list: 'Your towns',
    close: 'Close panel',
    actions: ['Build', 'Back', 'More actions'],
  },
  fr: {
    towns: 'Villes',
    list: 'Tes villes',
    close: 'Fermer le panneau',
    actions: ['Construire', 'Retour', 'Autres actions'],
  },
}[language]
const upright = { width: 360, height: 740 }
const layouts = [
  ['conflux', 316, 740],
  ['conflux', 360, 740],
  ['conflux', 716, 320],
  ['fortress', 430, 873],
  ['fortress', 873, 430],
]

const fits = (box, { width, height }) =>
  box.height >= 48 &&
  box.x >= 0 &&
  box.y >= 0 &&
  box.x + box.width <= width + 1 &&
  box.y + box.height <= height + 1

async function measureActions(bar, viewport) {
  const boxes = await Promise.all(
    (await bar.getByRole('button').all()).map((button) => button.boundingBox()),
  )
  const heights = boxes.map(({ height }) => height)
  return {
    aligned: Math.max(...heights) - Math.min(...heights) <= 1,
    visible: boxes.every((box) => fits(box, viewport)),
  }
}

const apart = (first, second) =>
  first.x + first.width <= second.x + 1 ||
  second.x + second.width <= first.x + 1 ||
  first.y + first.height <= second.y + 1 ||
  second.y + second.height <= first.y + 1

async function chooseTown({ page }, town, viewport) {
  const list = page.getByRole('dialog', { name: words.list })
  const row = list.getByRole('button', { name: new RegExp(`\\.${town}$`) })
  const close = list.getByRole('button', { name: words.close, exact: true })
  await expect(async () => {
    await row.scrollIntoViewIfNeeded()
    const boxes = await Promise.all([row.boundingBox(), close.boundingBox()])
    assert(
      boxes.every((box) => fits(box, viewport)),
      `${town} and Close fit the screen`,
    )
    assert(apart(...boxes), `Close leaves ${town} uncovered`)
  }).toPass({ timeout: 10000 })
  await page.screenshot({
    path: `${out}/list-${town}-${viewport.width}x${viewport.height}.png`,
  })
  await row.tap()
}

async function verifyTown(journey, [town, width, height]) {
  const { page, engine } = journey
  const viewport = { width, height }
  await page.setViewportSize(viewport)
  await chooseAction(journey, words.towns)
  await chooseTown(journey, town, viewport)
  await engine.untilMode('town')
  const bar = page.getByRole('navigation', { name: journey.words.actions })
  await expect(bar.getByRole('button')).toHaveCount(words.actions.length)
  for (const [position, name] of words.actions.entries())
    await expect(bar.getByRole('button').nth(position)).toHaveAccessibleName(
      name,
    )
  await expect
    .poll(() => measureActions(bar, viewport))
    .toEqual({ aligned: true, visible: true })
  await page.screenshot({ path: `${out}/town-${town}-${width}x${height}.png` })
  const modes = ['town']
  const unfollow = engine.onState(({ mode }) => {
    if (mode !== modes.at(-1)) modes.push(mode)
  })
  await bar.getByRole('button', { name: words.actions[1] }).tap()
  await engine.untilMode('map')
  await page.getByRole('button', { name: journey.words.centre }).waitFor()
  unfollow()
  assert.deepEqual(modes, ['town', 'map'], 'A touch exits the town once')
  return { town, width, height, actions: words.actions }
}

filesystem.mkdirSync(out, { recursive: true })
const journey = await openNativeJourney({
  browserName: kind,
  language,
  viewport: upright,
  scenario: creatureTownFixture,
  prepare: (page) =>
    page.addInitScript(() =>
      sessionStorage.setItem('heroes-goonk.storage-failed', 'true'),
    ),
})
try {
  await startScenario(journey, '000 - Creature abilities')
  assert.equal(journey.engine.current().towns.length, 10)
  const report = []
  for (const layout of layouts) report.push(await verifyTown(journey, layout))
  assert.deepEqual(journey.errors, [])
  filesystem.writeFileSync(
    `${out}/report.json`,
    JSON.stringify({ passed: true, language, kind, report }, null, 2),
  )
  console.log(
    'PASS town navigation: primary, Back, More; equal height; one native exit; both orientations',
  )
} finally {
  await journey.close()
}
