import { findBrowserModuleFile } from '../../scripts/browser-module-resolution.mts'
import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import sharp from 'sharp'
import { expect } from '../../tests/quality/node_modules/playwright/test.mjs'
import {
  assertInside,
  colourSpread,
  eventually,
  forEachBrowser,
} from './engine-bridge-fixture.mjs'
import { silenceTestAudio } from './silent-audio.mjs'

const repository = path.resolve(import.meta.dirname, '../..')
const review = JSON.parse(
  readFileSync(
    path.join(repository, 'docs/ui-audit/component-needs.json'),
    'utf8',
  ),
)
const sizes = [
  { width: 320, height: 568 },
  { width: 360, height: 640 },
  { width: 640, height: 360 },
  { width: 568, height: 280 },
  { width: 1280, height: 720 },
]
const wording = {
  fr: {
    language: 'Français',
    recruitment: 'Recrutement',
    recruit: 'Recruter',
    confirm: 'Confirmer',
    back: 'Retour',
    skills: 'Capacités',
    forms: 'Évolutions',
    quantity: 'Quantité',
    lead: 'Picpique',
    close: 'Fermer',
  },
  en: {
    language: 'English',
    recruitment: 'Recruitment',
    recruit: 'Recruit',
    confirm: 'Confirm',
    back: 'Back',
    skills: 'Abilities',
    forms: 'Evolutions',
    quantity: 'Quantity',
    lead: 'Picpique',
    close: 'Close',
  },
}
const button = (scope, name) => scope.getByRole('button', { name, exact: true })

async function openCatalogue(browser, output) {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  await silenceTestAudio(page)
  await page.route('http://catalogue.test/**', (route) => {
    const { pathname } = new URL(route.request().url())
    const resource = decodeURIComponent(pathname)
    const file = pathname.startsWith('/web/')
      ? findBrowserModuleFile(repository, resource.slice(1))
      : path.join(output, resource)
    if (existsSync(file)) return route.fulfill({ path: file })
    errors.push('Missing file: ' + pathname)
    return route.fulfill({ status: 404 })
  })
  await page.goto('http://catalogue.test/design-system.html')
  return { page, errors }
}

async function checkButton(page) {
  const back = button(page, 'Retour')
  const still = await back.boundingBox()
  await expect(back).toHaveCSS('border-top-width', '1px')
  await expect(back).toHaveCSS('border-image-source', 'none')
  await expect(back).toHaveCSS('font-weight', '400')
  await expect(back).toHaveCSS('background-image', /stone\.png/)
  await expect(back).toHaveCSS('transition-duration', /0\.\d+s/)
  await back.hover()
  await expect(back).not.toHaveCSS('box-shadow', /inset|^none$/)
  assert.deepEqual(await back.boundingBox(), still, 'Hover moves nothing')
  const hovered = await back.screenshot()
  await page.mouse.down()
  await eventually(
    async () => hovered.equals(await back.screenshot()),
    (same) => !same,
    'A press shows a ripple',
  )
  await page.mouse.up()
  await button(page.getByRole('status'), 'Fermer').click()
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(back).toHaveCSS('transition-duration', '0s')
  await page.emulateMedia({ reducedMotion: 'no-preference' })
}

async function checkControls(page) {
  const accordion = button(page, 'Capacités de la créature')
  await accordion.click()
  await page.getByRole('region', { name: 'Capacités de la créature' }).waitFor()
  assert.equal(await accordion.getAttribute('aria-expanded'), 'true')
  const former = button(page, 'Déplacement sur la carte')
  assert.equal(await former.getAttribute('aria-expanded'), 'true')
  const thumb = page.getByRole('slider', { name: 'Quantité' }).first()
  assert((await colourSpread(thumb)) > 15, 'The slider thumb is golden')
}

async function checkInventory(page) {
  await button(page, 'Écrans').click()
  const list = page
    .getByRole('navigation', { name: 'Écrans du jeu' })
    .getByRole('button')
  assert.equal(await list.count(), review.screenCount)
  for (const [index, screen] of review.screens.entries()) {
    await list.nth(index).click()
    await page.getByRole('link', { name: screen.source }).first().waitFor()
    assert.equal(
      await page.getByRole('strong').count(),
      screen.needs.length,
      'Every needed component is listed for ' + screen.id,
    )
  }
  await page.getByLabel('Rechercher un écran').fill('spellbook')
  assert.equal(await list.count(), 1)
  await chooseLanguage(page, 'en')
  await page.getByRole('heading', { name: 'Battle', level: 2 }).waitFor()
  await chooseLanguage(page, 'fr')
  await button(page, 'Composants').click()
}

async function chooseLanguage(page, language) {
  await page.getByRole('combobox', { name: /^(Langue|Language)$/ }).click()
  await page
    .getByRole('option', { name: wording[language].language, exact: true })
    .click()
  await page.getByRole('listbox').waitFor({ state: 'detached' })
}

async function assertNoOverflow(page, size) {
  const { width } = await sharp(
    await page.screenshot({ fullPage: true }),
  ).metadata()
  assert.equal(width, size.width, 'The page never scrolls sideways')
}

async function checkGeometry({ page, words, size }) {
  const text = page.getByRole('main')
  const stats = await text.getByRole('definition').all()
  const last = await stats.at(-1).boundingBox()
  const skills = text.getByRole('heading', { name: words.skills })
  if (size.height > size.width)
    assert((await skills.boundingBox()).y >= last.y + last.height - 1)
  const screen = { x: 0, y: 0, ...size }
  for (const name of [words.recruit, words.back])
    assertInside(
      await button(page, name).boundingBox(),
      screen,
      'Actions stay on the screen',
    )
}

async function recruit({ page, words, size }) {
  await button(page, words.recruitment).click()
  const forms = page
    .getByRole('navigation', { name: words.forms })
    .getByRole('button')
  await forms.first().waitFor()
  await assertNoOverflow(page, size)
  await checkGeometry({ page, words, size })
  const damage = (range) =>
    page.getByRole('definition').filter({ hasText: range }).waitFor()
  await forms.nth(0).click()
  await page.getByRole('heading', { name: words.lead, exact: true }).waitFor()
  await damage('4–7')
  await forms.nth(2).click()
  await damage('7–12')
  await page.getByRole('spinbutton', { name: words.quantity }).fill('3')
  await page.getByText('912', { exact: true }).waitFor()
  await button(page, words.recruit).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByText('912', { exact: true }).waitFor()
  await button(dialog, words.confirm).click()
  await dialog.waitFor({ state: 'detached' })
  await button(page.getByRole('status'), words.close).click()
  await button(page, words.back).click()
}

async function checkPictures(page) {
  for (const picture of await page.getByRole('img', { name: /./ }).all()) {
    if (!(await picture.isVisible())) continue
    await picture.scrollIntoViewIfNeeded()
    assert((await colourSpread(picture)) > 2, 'Every picture is drawn')
  }
}

const output = mkdtempSync(path.join(tmpdir(), 'heroes-catalogue-'))
process.env.HEROES_KIT_OUTPUT = output
process.chdir(repository)
await import('../../scripts/build-design-system.mjs')
try {
  await forEachBrowser(async ({ name, browser }) => {
    const { page, errors } = await openCatalogue(browser, output)
    await checkButton(page)
    await checkControls(page)
    await checkInventory(page)
    for (const size of sizes) {
      await page.setViewportSize(size)
      for (const [language, words] of Object.entries(wording)) {
        await chooseLanguage(page, language)
        await assertNoOverflow(page, size)
        await recruit({ page, words, size })
      }
    }
    await checkPictures(page)
    assert.deepEqual(errors, [])
    console.log('PASS', name, review.screenCount, 'screens and a recruitment')
  })
} finally {
  rmSync(output, { recursive: true, force: true })
}
