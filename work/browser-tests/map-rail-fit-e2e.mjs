import assert from 'node:assert/strict'
import {
  boxesOverlap,
  inEachBrowser,
  openPageBridge,
  playerLanguage,
  visibleBox,
} from './page-bridge-fixture.mjs'

const viewports = [
  { width: 716, height: 223 },
  { width: 716, height: 279 },
  { width: 568, height: 320 },
  { width: 873, height: 430 },
  { width: 932, height: 430 },
]
const heroNames = ['Gardien de Bubu', 'Gardien de DioupDioup', 'Gretchin']
const mapState = {
  mode: 'map',
  turn: true,
  day: 1,
  resources: [120, 110, 120, 110, 106, 110, 101675, 100],
  hasPath: true,
  heroId: 1,
  exchangePartners: [{ id: 2, name: heroNames[1] }],
  heroes: heroNames.map((name, index) => ({
    id: index + 1,
    index,
    name,
    movement: 1000000,
    movementLimit: 2000,
    mana: 970,
    manaLimit: 10,
    hasSpellbook: false,
  })),
}

async function checkCalendar(page, size) {
  const calendar = page.getByRole('button', { name: /Recrues dans 7 jours$/ })
  const frame = await visibleBox(calendar, 'The calendar is visible')
  for (const text of ['1J 1S 1M', 'Recrues', '7 j']) {
    const line = await visibleBox(
      calendar.getByText(text, { exact: true }),
      `${text} is visible`,
    )
    assert(
      line.y >= frame.y + 2 && line.bottom <= frame.bottom - 2,
      `${size}: the calendar text stays inside its border`,
    )
  }
}

async function checkHeroBar(page, size) {
  const navigation = page.getByRole('navigation', { name: 'Actions du jeu' })
  const summary = navigation.getByRole('region', {
    name: 'Déplacements et magie restants des héros',
  })
  const active = summary.getByRole('button', { pressed: true })
  const part = (text) =>
    visibleBox(active.getByText(text), `${size}: ${text} is visible`)
  const name = await part(heroNames[0])
  const points = await part(/^1\s000\s000 M$/u)
  const magic = [await part('Magie 970/10'), await part('Sans grimoire')]
  for (const line of magic) {
    assert(!boxesOverlap(name, line), `${size}: hero name clears the mana`)
    assert(!boxesOverlap(points, line), `${size}: movement clears the mana`)
  }
  const bar = await visibleBox(summary, 'The hero bar is visible')
  const rail = await visibleBox(navigation, 'The command rail is visible')
  assert(
    rail.right - bar.right <= 6,
    `${size}: the hero bar spans the command rail`,
  )
}

await inEachBrowser(async ({ browser }) => {
  const context = await browser.newContext({
    hasTouch: true,
    storageState: playerLanguage('fr'),
  })
  for (const viewport of viewports) {
    const page = await context.newPage()
    await page.setViewportSize(viewport)
    const bridge = await openPageBridge(page)
    await bridge.state(mapState)
    const size = `${viewport.width}x${viewport.height}`
    await checkCalendar(page, size)
    await checkHeroBar(page, size)
    assert.deepEqual(bridge.errors, [])
    await page.close()
  }
})
console.log('PASS map rail fits short landscapes')
