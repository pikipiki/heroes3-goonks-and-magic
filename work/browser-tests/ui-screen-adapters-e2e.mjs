import assert from 'node:assert/strict'
import { expect } from '../../tests/quality/node_modules/playwright/test.mjs'
import {
  assertInside,
  forEachBrowser,
  openEngineBridge,
  savedLanguage,
  visibleBox,
} from './engine-bridge-fixture.mjs'

const viewports = [
  { width: 320, height: 568 },
  { width: 360, height: 659 },
  { width: 568, height: 280 },
  { width: 716, height: 279 },
]
const phrases = {
  en: {
    close: 'Close',
    back: /^(?:←\s*)?Back$/,
    section: 'Hero sheet section',
    army: /^Army/,
    bag: /^Backpack/,
    worn: /^Equipment/,
    commander: 'Open commander',
    moving: 'Moving: Amulet',
    actions: {
      guild: ['Classic view'],
      tavern: ['Thieves’ Guild', 'Invite a hero'],
      result: ['✓ Confirm'],
      login: ['Connect'],
      campaign: ['Start scenario'],
    },
  },
  fr: {
    close: 'Fermer',
    back: /^(?:←\s*)?Retour$/,
    section: 'Rubrique de la fiche du héros',
    army: /^Armée/,
    bag: /^Sac/,
    worn: /^Équipement/,
    commander: 'Ouvrir le commandant',
    moving: 'Déplacement : Amulet',
    actions: {
      guild: ['Vue classique'],
      tavern: ['Guilde des voleurs', 'Inviter un héros'],
      result: ['✓ Confirmer'],
      login: ['Se connecter'],
      campaign: ['Démarrer le scénario'],
    },
  },
}
const titleSizes = {
  hero: '14px',
  guild: '16px',
  tavern: '16px',
  portrait: '22px',
  landscape: '18px',
}
const longText = 'A long magical description. '.repeat(20)
const heroWindow = {
  id: 1,
  name: 'Sylvia',
  owned: true,
  level: 1,
  className: 'Knight',
  mana: 10,
  manaLimit: 10,
  commanderIcon: 0,
  primarySkills: [2, 2, 1, 1],
  slots: Array.from({ length: 19 }, (_unused, slot) => ({ slot })),
}
const heroScreen = { mode: 'hero', turn: true, heroWindow }
const movingScreen = {
  ...heroScreen,
  heroWindow: { ...heroWindow, picked: { name: 'Amulet', icon: 1 } },
}
const recruit = (id, name, className) => ({ id, name, className, level: 1 })
const screens = {
  hero: heroScreen,
  guild: {
    mode: 'mage-guild',
    mageGuild: {
      town: 2,
      levels: 5,
      built: 1,
      spells: [
        {
          id: 15,
          name: 'Magic Arrow',
          level: 1,
          description: longText,
          x: 0,
          y: 0,
        },
      ],
    },
  },
  tavern: {
    mode: 'dialog',
    dialogKind: 'tavern',
    turn: true,
    tavern: {
      cost: 2500,
      canRecruit: true,
      thievesGuild: true,
      invite: true,
      rumor: 'A rumor from the barkeep.',
    },
    tavernHeroes: {
      0: recruit(31, 'Melodia', 'Druid'),
      1: recruit(32, 'Ryland', 'Ranger'),
    },
  },
  result: {
    mode: 'dialog',
    dialogKind: 'battle-result',
    battleResult: {
      won: true,
      description: 'A glorious victory!',
      sides: [
        {
          name: 'Sylvia',
          winner: true,
          losses: [{ id: 0, name: 'Pikeman', count: 1 }],
        },
        { name: 'Enemy', winner: false, losses: [] },
      ],
    },
  },
  login: { mode: 'online-login', onlineHasAccount: false },
  campaign: {
    mode: 'campaign-scenario',
    campaignScenario: {
      name: 'Long Live the Queen',
      selected: 0,
      bonus: 0,
      difficulty: 1,
      chooseDifficulty: true,
      canStart: true,
      scenarioName: 'Homecoming',
      scenarioDescription: longText,
      scenarios: [{ id: 0, name: 'Homecoming', available: true }],
      bonuses: [{ id: 0, description: '14 Pikemen' }],
    },
  },
}

async function checkCommand(control, size, message) {
  const box = await visibleBox(control, message)
  assertInside(box, { x: 0, y: 0, ...size }, message)
  const place = JSON.stringify(box)
  assert(box.width >= 48 && box.height >= 48, `48 px ${message} ${place}`)
  await expect(control, 'Square corners ' + message).toHaveCSS(
    'border-radius',
    '0px',
  )
  await expect(control, 'No layout animation ' + message).not.toHaveCSS(
    'transition-property',
    /(?:^|, )all(?:,|$)/,
  )
}

async function checkScreen({ page, size, words, label }, screen) {
  const button = (name) => page.getByRole('button', { name, exact: true })
  const names = [...(words.actions[screen] ?? [])]
  if (screen !== 'result') names.unshift(words.close)
  for (const name of names)
    await checkCommand(button(name), size, `${name} ${screen} ${label}`)
  const landscape = size.width > size.height
  const titleSize = landscape
    ? (titleSizes[screen] ?? titleSizes.landscape)
    : titleSizes.portrait
  const heading = page.getByRole('heading').first()
  await expect(heading, `Title size ${screen} ${label}`).toHaveCSS(
    'font-size',
    titleSize,
  )
  const back = page.getByRole('button', { name: words.back })
  assert.equal(await back.count(), 0, `No return button ${screen} ${label}`)
}

async function checkHeroSections({ page, bridge, words, label }) {
  const section = page.getByRole('combobox', { name: words.section })
  const option = (name) => page.getByRole('option', { name })
  for (const name of [words.bag, words.worn]) {
    await section.tap()
    await option(name).tap()
    await expect(section, label).toHaveText(name)
  }
  await bridge.replace(movingScreen)
  await page.getByRole('heading', { name: words.moving }).waitFor()
  await expect(
    page.getByRole('button', { name: words.commander }),
    'The commander waits for the artefact ' + label,
  ).toBeDisabled()
  await section.tap()
  await expect(
    option(words.army),
    'The army waits for the artefact ' + label,
  ).toBeDisabled()
  await page.keyboard.press('Escape')
  await page.getByRole('listbox').waitFor({ state: 'detached' })
}

async function checkLanguage(name, browser, language) {
  const page = await browser.newPage({
    viewport: viewports[0],
    hasTouch: true,
    storageState: savedLanguage(language),
  })
  page.setDefaultTimeout(15_000)
  const bridge = await openEngineBridge(page)
  for (const size of viewports) {
    await page.setViewportSize(size)
    const label = JSON.stringify({ name, language, size })
    const journey = { page, bridge, size, words: phrases[language], label }
    for (const [screen, state] of Object.entries(screens)) {
      await bridge.replace(state)
      await checkScreen(journey, screen)
      if (screen === 'hero') await checkHeroSections(journey)
    }
  }
  assert.deepEqual(bridge.errors, [])
  await page.close()
}

await forEachBrowser(async ({ name, browser }) => {
  for (const language of ['fr', 'en'])
    await checkLanguage(name, browser, language)
  console.log('PASS', name, 'six screens share their commands and titles')
})
