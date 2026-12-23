import assert from 'node:assert/strict'
import { chromium, webkit } from 'playwright-core'
import { expect } from '../../tests/quality/node_modules/playwright/test.mjs'
import { serveWithMaps } from './native-map-overlay.mjs'
import { followPublishedState } from './native-published-state.mjs'
import { openSavedProfile } from './saved-profile.mjs'
import { silenceTestAudio } from './silent-audio.mjs'

const engines = { chromium, webkit }
const installationLimit = Number(process.env.GOONK_INSTALLATION_LIMIT || 240000)
const answerLimit = 30000
const scenarioPath = 'Maps/003-Goonks-WoG.vmap'

export const phrases = {
  en: {
    adventure: 'New adventure',
    browse: /Browse maps/,
    more: /^(Other|More) actions$/,
    start: 'Start adventure',
    catalogue: 'Adventure map',
    scene: 'Touch game scene',
    centre: 'Center on hero',
    actions: 'Game actions',
    close: 'Close',
    menu: 'Game menu',
    settings: 'Settings',
    oneClickMovement: 'One-click movement',
  },
  fr: {
    adventure: 'Nouvelle aventure',
    browse: /Parcourir les cartes/,
    more: /^(Autres actions|Plus d’actions)$/,
    start: 'Commencer l’aventure',
    catalogue: 'Carte d’aventure',
    scene: 'Scène de jeu tactile',
    centre: 'Recentrer sur le héros',
    actions: 'Actions du jeu',
    close: 'Fermer',
    menu: 'Menu du jeu',
    settings: 'Réglages',
    oneClickMovement: 'Déplacement en un clic',
  },
}

function followErrors(page) {
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  return errors
}

async function openPage(engine, options) {
  if (engine === chromium) {
    const { context, close } = await openSavedProfile(engine, options)
    return { page: await context.newPage(), close }
  }
  const browser = await engine.launch()
  const page = await browser.newPage(options)
  return { page, close: () => browser.close() }
}

async function preparePage(engine, site, { language, viewport }) {
  const { page, close } = await openPage(engine, {
    viewport,
    hasTouch: true,
    proxy: { server: site.origin },
  })
  page.setDefaultTimeout(answerLimit)
  await silenceTestAudio(page)
  await page.addInitScript(
    (locale) => localStorage.setItem('heroes-goonk.language', locale),
    language,
  )
  return { page, close }
}

export async function openNativeJourney({
  origin = process.env.GOONK_TEST_ORIGIN || 'http://127.0.0.1:8767',
  browserName = 'chromium',
  language = 'en',
  viewport = { width: 390, height: 844 },
  scenario,
  prepare = async () => {},
}) {
  assert(engines[browserName], `Unsupported browser: ${browserName}`)
  assert(phrases[language], `Unsupported language: ${language}`)
  const site = await serveWithMaps(
    origin,
    scenario ? { [scenarioPath]: scenario } : {},
  )
  const { page, close: closePage } = await preparePage(
    engines[browserName],
    site,
    { language, viewport },
  )
  const errors = followErrors(page)
  const engine = await followPublishedState(page)
  await prepare(page)
  const close = async () => {
    await closePage()
    site.close()
  }
  const journey = { page, engine, errors, close, words: phrases[language] }
  await page.goto(`${origin}/?mobile=1`)
  await engine.until(
    ({ mode }) => mode === 'menu',
    'The installed game reaches its menu',
    installationLimit,
  )
  return journey
}

export async function chooseAction({ page, words }, name) {
  const bar = page.getByRole('navigation', { name: words.actions })
  const direct = bar.getByRole('button', { name, exact: true })
  const overflow = bar.getByRole('button', { name: words.more })
  const entry = page.getByRole('menuitem', { name, exact: true })
  const answer = { timeout: 5000 }
  await expect(async () => {
    if (await direct.isVisible()) return direct.tap(answer)
    if (!(await entry.isVisible())) await overflow.tap(answer)
    return entry.tap(answer)
  }).toPass({ timeout: answerLimit })
}

export async function openLobby({ page, engine, words }) {
  await page.getByRole('button', { name: words.adventure }).tap()
  return engine.until(
    ({ mode, lobbyReady, selectedMap, mapsLoading }) =>
      mode === 'lobby' && lobbyReady && Boolean(selectedMap) && !mapsLoading,
    'The engine publishes its whole scenario list',
  )
}

export async function selectScenario({ page, engine, words }, name) {
  await engine.until(
    ({ maps }) => maps?.some((map) => map.name === name),
    `The engine lists ${name}`,
  )
  await page.getByRole('button', { name: words.browse }).tap()
  const catalogue = page.getByRole('dialog', { name: words.catalogue })
  await catalogue.getByRole('searchbox').fill(name)
  await catalogue
    .getByRole('button')
    .filter({ has: page.getByText(name, { exact: true }) })
    .tap()
  return engine.until(
    ({ selectedMap, lobbyReady }) => selectedMap === name && lobbyReady,
    `The engine selects ${name}`,
  )
}

export async function beginAdventure({ page, engine, words }) {
  await page.getByRole('button', { name: words.start }).tap()
  await engine.until(
    ({ mode, turn, heroName }) => mode === 'map' && turn && Boolean(heroName),
    'The engine starts the first turn',
  )
  await page.getByRole('button', { name: words.centre }).waitFor()
}

export async function startScenario(journey, name) {
  await openLobby(journey)
  await selectScenario(journey, name)
  await beginAdventure(journey)
}

export async function openTown(journey, name) {
  await chooseAction(journey, name)
  return journey.engine.untilMode('town')
}

export async function separateRouteAndMove({ page, words }) {
  const button = (scope, name) =>
    scope.getByRole('button', { name, exact: true })
  await button(page, words.menu).tap()
  await button(page.getByRole('dialog'), words.settings).tap()
  const settings = page.getByRole('dialog', { name: words.settings })
  await settings.getByLabel(words.oneClickMovement, { exact: true }).uncheck()
  await button(settings, words.close).tap()
  await settings.waitFor({ state: 'hidden' })
}

export async function tapBesideHero({ page, engine, words }, { right, down }) {
  await page.getByRole('button', { name: words.centre }).tap()
  const scene = await page
    .getByLabel(words.scene, { exact: true })
    .boundingBox()
  const { view } = engine.current().mapOverview
  const covering = Math.max(scene.width / view.w, scene.height / view.h)
  const readable = Math.min(scene.width / 320, scene.height / 420)
  const scale =
    scene.width > scene.height
      ? covering
      : Math.min(1.4, Math.max(0.8, readable))
  await page.touchscreen.tap(
    scene.x + scene.width / 2 + right * 32 * scale,
    scene.y + scene.height / 2 + down * 32 * scale,
  )
}

export async function countDistinctFrames(locator, expected) {
  const frames = new Set()
  const deadline = Date.now() + answerLimit
  while (frames.size < expected && Date.now() < deadline)
    frames.add((await locator.screenshot()).toString('base64'))
  return frames.size
}

export async function closePanel({ page, engine, words }, mode) {
  await page.getByRole('button', { name: words.close, exact: true }).tap()
  return engine.untilMode(mode)
}
