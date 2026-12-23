import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { createTranslator } from '../../web/i18n.mjs'
import {
  eventually,
  forEachBrowser,
  openEngineBridge,
  savedLanguage,
} from './engine-bridge-fixture.mjs'
import { screenCases, stateFor } from './material-screen-cases.mjs'

const readCatalogue = (name) =>
  JSON.parse(
    readFileSync(
      path.resolve(import.meta.dirname, `../../web/i18n-${name}.json`),
      'utf8',
    ),
  )
const translate = createTranslator(
  readCatalogue('dictionary'),
  readCatalogue('aliases'),
)
const viewports = [
  { width: 390, height: 844 },
  { width: 844, height: 390 },
]
const foreignWords = {
  en: /[àâçèéêîôùûœ]|(?<!\p{L})(?:choisis|touche|retour|aucun|aucune|fermer|niveau|recruter|bâtiment|joueur|héros|évolution)(?!\p{L})/iu,
  fr: /(?<!\p{L})(?:your|choose|settings|back|close|confirm|cancel|available|upgrade|recruit|building|spell|turn)(?!\p{L})/iu,
}
const menuWords = {
  fr: {
    menu: 'Menu du jeu',
    close: 'Fermer',
    pages: ['Réglages', 'Codes de triche', 'Stockage du jeu'],
  },
  en: {
    menu: 'Game menu',
    close: 'Close',
    pages: ['Settings', 'Cheat codes', 'Game storage'],
  },
}
const labelled =
  /(?:button|heading|tab|combobox|option) "((?:[^"\\]|\\.)*)"(?: \[[^\]]*\])*(?:: (.*))?$/

async function controlLabels(page) {
  const tree = await page.ariaSnapshot()
  return tree
    .split('\n')
    .map((line) => line.match(labelled))
    .filter(Boolean)
    .flatMap(([, name, content]) => [name, content])
    .filter(Boolean)
}

async function checkLanguage(page, language, message) {
  const findings = async () => {
    const labels = await controlLabels(page)
    assert(labels.length > 0, 'The screen has labelled controls: ' + message)
    return labels.filter(
      (label) =>
        foreignWords[language].test(label) ||
        translate(label, language) !== label,
    )
  }
  await eventually(
    findings,
    (labels) => labels.length === 0,
    `Every control uses ${language} on ${message}`,
  )
}

const caseNamed = (name) => screenCases.find(([entry]) => entry === name)

async function openCase(bridge, entry) {
  await bridge.replace({ mode: 'map' })
  await bridge.replace(stateFor(entry))
}

async function checkHeroSections(page, bridge, language) {
  await openCase(bridge, caseNamed('hero-army'))
  const field = page.getByRole('combobox').first()
  const options = page.getByRole('option')
  await field.tap()
  await options.first().waitFor()
  await checkLanguage(page, language, 'the hero section list')
  const names = await options.allInnerTexts()
  assert.equal(names.length, 5, 'Every hero section is offered')
  await options.first().tap()
  await options.first().waitFor({ state: 'detached' })
  for (const name of names.slice(1, 4)) {
    await field.tap()
    await page.getByRole('option', { name, exact: true }).tap()
    await options.first().waitFor({ state: 'detached' })
    await checkLanguage(page, language, 'hero section ' + name)
  }
}

async function checkGuildViews(page, bridge, language) {
  await openCase(bridge, caseNamed('thieves-profiles'))
  const tabs = page.getByRole('tab')
  await tabs.first().waitFor()
  for (const name of await tabs.allInnerTexts()) {
    const tab = page.getByRole('tab', { name, exact: true })
    await tab.tap()
    await page.getByRole('tab', { name, exact: true, selected: true }).waitFor()
    await checkLanguage(page, language, 'thieves guild ' + name)
  }
}

async function checkGameMenu(page, bridge, language) {
  const words = menuWords[language]
  for (const name of words.pages) {
    await openCase(bridge, caseNamed('settings'))
    await page.getByRole('button', { name: words.menu, exact: true }).tap()
    const dialog = page.getByRole('dialog')
    await dialog.getByRole('button', { name, exact: true }).tap()
    await dialog.getByRole('heading', { name, exact: true }).waitFor()
    await checkLanguage(page, language, 'game menu ' + name)
    await dialog.getByRole('button', { name: words.close, exact: true }).tap()
    await dialog.waitFor({ state: 'detached' })
  }
}

await forEachBrowser(async ({ name, browser }) => {
  for (const language of ['fr', 'en'])
    for (const viewport of viewports) {
      const page = await browser.newPage({
        viewport,
        hasTouch: true,
        storageState: savedLanguage(language),
      })
      const bridge = await openEngineBridge(page)
      for (const entry of screenCases) {
        await openCase(bridge, entry)
        await checkLanguage(page, language, entry[0] + ' ' + viewport.width)
      }
      await checkHeroSections(page, bridge, language)
      await checkGuildViews(page, bridge, language)
      await checkGameMenu(page, bridge, language)
      assert.deepEqual(bridge.errors, [])
      await page.close()
      console.log(
        'PASS',
        name,
        language,
        viewport.width,
        screenCases.length,
        'screens use one language',
      )
    }
})
