import { findBrowserModuleFile } from '../../scripts/browser-module-resolution.mts'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { writeFile } from 'node:fs/promises'
import { extname, join } from 'node:path'
import {
  chromium,
  expect,
  webkit,
} from '../../tests/quality/node_modules/playwright/test.mjs'
import { compareStorybookPixels } from '../../tests/quality/storybook-pixels.mts'
import { silenceTestAudio } from './silent-audio.mts'
import { launchForCapture } from './stable-capture.mts'
import { exerciseLists, exerciseMenu } from './remaining-g2-actions.mts'

const [workspace, reference, output, theme] = process.argv.slice(2)
const origin = 'http://localhost'
const focusedLists = process.env.FOCUSED_LISTS === '1'
const focusedMenu = process.env.FOCUSED_MENU === '1'
const menuTargets = new Map([
  ['fr-320', 'muted'],
  ['en-320', 'unmuted'],
  ['en-1180', 'muted'],
])
assert.ok(!focusedLists || theme === 'lists')
const modes = { lists: exerciseLists, menu: exerciseMenu }
assert.ok(theme in modes)
const nativeMap = {
  mode: 'map',
  sessionState: 6,
  turn: true,
  day: 2,
  heroName: 'Christian',
  heroId: 13,
  heroMana: 10,
  heroManaLimit: 20,
  movement: 1500,
  soundVolume: 75,
  musicVolume: 75,
  audioMuted: false,
  autosaveAllowed: true,
  heroes: [
    {
      index: 0,
      id: 13,
      name: 'Christian',
      movement: 1500,
      movementLimit: 1600,
      mana: 10,
      manaLimit: 20,
    },
    {
      index: 1,
      id: 21,
      name: 'Catherine',
      movement: 760,
      movementLimit: 1600,
      mana: 8,
      manaLimit: 20,
    },
  ],
  towns: [
    { index: 0, id: 501, name: 'Bastion Rouge' },
    { index: 1, id: 502, name: 'Bastion Bleu' },
  ],
}
const types = {
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.css': 'text/css',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
}
const viewports = [
  { width: 320, height: 568 },
  { width: 716, height: 279 },
  { width: 820, height: 1180 },
  { width: 1180, height: 820 },
]
const digest = (value) => createHash('sha256').update(value).digest('hex')

function fixture(locale) {
  return `<!doctype html><html lang="${locale}">
  <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
  <link rel="stylesheet" href="/web/mobile.css"><link rel="stylesheet" href="/web/game-menu.css">
  <link rel="stylesheet" href="/web/h3-theme.css"><link rel="stylesheet" href="/web/mobile-upgrade.css">
  <link rel="stylesheet" href="/web/mobile-followup.css">
  <canvas id="canvas" width="800" height="600"></canvas>
  <script type="module">
    import { setLanguage } from '/web/i18n.mjs'
    sessionStorage.setItem('heroes-goonk.storage-failed','true')
    setLanguage(${JSON.stringify(locale)})
    const publish = detail => window.dispatchEvent(new CustomEvent('goonk-state',{detail}))
    const audioContext = new (window.AudioContext || window.webkitAudioContext)()
    window.Module = {
      SDL2: { audioContext },
      _vcmiMobileEnable() {},
      _vcmiMobileCommand(...args) {
        return fetch('/native/command', {method:'POST', body:JSON.stringify(args)})
          .then(async response => { if (response.status === 200) publish(await response.json()) })
      },
    }
    await import('/web/mobile.mjs')
    if (${theme === 'menu'}) await import('/web/game-menu.mjs')
    publish(${JSON.stringify(nativeMap)})
  </script>`
}

function nativeBoundary() {
  const commands = []
  let frame = { ...nativeMap }
  const returnToMenu = Promise.withResolvers()
  async function respond(route) {
    const args = route.request().postDataJSON()
    commands.push(args)
    const [action, value, preview] = args
    if (action === 4) {
      const hero = nativeMap.heroes[value]
      frame = {
        ...frame,
        heroId: hero.id,
        heroName: hero.name,
        movement: hero.movement,
        heroMana: hero.mana,
      }
    } else if (action === 5) {
      frame = {
        ...frame,
        mode: 'town',
        townName: nativeMap.towns[value].name,
        townFaction: 'core:castle',
        armyTownId: nativeMap.towns[value].id,
      }
    } else if (action === 28 && preview === 0) {
      frame = {
        ...frame,
        audioMuted: value === 1,
        soundVolume: value === 1 ? 0 : 75,
        musicVolume: value === 1 ? 0 : 75,
      }
    } else if (action === 71) {
      await returnToMenu.promise
      frame = { mode: 'menu', sessionState: 0, audioMuted: frame.audioMuted }
    } else return route.fulfill({ status: 204 })
    return route.fulfill({ json: frame })
  }
  return { commands, resume: returnToMenu.resolve, respond }
}

async function capture(page) {
  await page.mouse.move(2, 2)
  const screenshot = () =>
    page.screenshot({ animations: 'disabled', caret: 'hide' })
  let previous = await screenshot()
  await expect
    .poll(async () => {
      const current = await screenshot()
      const exact = digest(current) === digest(previous)
      previous = current
      return exact
    })
    .toBe(true)
  return previous
}

async function sample(page, source, locale) {
  const boundary = nativeBoundary()
  const errors = []
  const navigations = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('framenavigated', (frame) => {
    if (frame === page.mainFrame()) navigations.push(frame.url())
  })
  await silenceTestAudio(page)
  await page.route('**/*', (route) => {
    const { origin: requested, pathname } = new URL(route.request().url())
    if (requested !== origin) return route.abort()
    if (pathname === '/coverage')
      return route.fulfill({ contentType: 'text/html', body: fixture(locale) })
    if (pathname === '/native/command') return boundary.respond(route)
    if (pathname === '/opfs-worker.js')
      return route.fulfill({
        contentType: 'text/javascript',
        body: 'export const opfsList = async () => ({})',
      })
    const type = types[extname(pathname)]
    if (!type || !pathname.startsWith('/web/'))
      return route.fulfill({ status: 404 })
    return route.fulfill({
      contentType: type,
      path: findBrowserModuleFile(source, pathname.slice(1)),
    })
  })
  try {
    await page.goto(origin + '/coverage?mobile=1')
    const images = await modes[theme](page, boundary, () => capture(page), {
      focusedLists,
      locale,
      menuState: focusedMenu
        ? menuTargets.get(`${locale}-${page.viewportSize().width}`)
        : undefined,
    })
    assert.deepEqual(errors, [])
    assert.deepEqual(navigations, [origin + '/coverage?mobile=1'])
    return images
  } catch (error) {
    const accessibility = await page
      .getByRole('document')
      .ariaSnapshot()
      .catch(() => '')
    throw new Error(
      JSON.stringify({ errors, accessibility, native: boundary.commands }),
      { cause: error },
    )
  } finally {
    boundary.resume()
  }
}

const rows = []
for (const driver of focusedLists
  ? [chromium]
  : focusedMenu
    ? [webkit]
    : [chromium, webkit]) {
  const browser = await launchForCapture(driver)
  try {
    for (const locale of focusedLists ? ['fr'] : ['fr', 'en'])
      for (const viewport of focusedLists ? viewports.slice(-1) : viewports) {
        if (focusedMenu && !menuTargets.has(`${locale}-${viewport.width}`))
          continue
        const images = []
        for (const source of [reference, workspace]) {
          const page = await browser.newPage({
            viewport,
            hasTouch: true,
            reducedMotion: 'reduce',
            serviceWorkers: 'block',
          })
          try {
            images.push(await sample(page, source, locale))
          } finally {
            await page.close()
          }
        }
        const [expected, actual] = images
        assert.deepEqual(Object.keys(expected), Object.keys(actual))
        for (const name of Object.keys(expected)) {
          const key = `${driver.name()}-${locale}-${viewport.width}-${name}`
          await writeFile(join(output, key + '-expected.png'), expected[name])
          await writeFile(join(output, key + '-actual.png'), actual[name])
          rows.push({
            state: name,
            browser: driver.name(),
            locale,
            viewport,
            changedPixels: compareStorybookPixels(expected[name], actual[name])
              .changedPixels,
            expectedSha256: digest(expected[name]),
            actualSha256: digest(actual[name]),
          })
        }
      }
  } finally {
    await browser.close()
  }
}
await writeFile(join(output, 'comparison.json'), JSON.stringify(rows, null, 2))
assert.equal(rows.length, focusedLists ? 2 : focusedMenu ? 3 : 64)
assert.ok(rows.every((row) => row.changedPixels === 0))
