import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { writeFile } from 'node:fs/promises'
import { extname, join, resolve, sep } from 'node:path'
import {
  chromium,
  expect,
  webkit,
} from '../../tests/quality/node_modules/playwright/test.mjs'
import { compareStorybookPixels } from '../../tests/quality/storybook-pixels.mjs'
import { launchForCapture } from './stable-capture.mjs'

const [workspace, reference, output] = process.argv.slice(2)
const origin = 'http://localhost'
const dimensions = [
  { width: 360, height: 640 },
  { width: 844, height: 390 },
  { width: 820, height: 1180 },
  { width: 1180, height: 820 },
]
const mimes = {
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.json': 'application/json',
}
const names = {
  fr: {
    region: 'Déplacements et magie restants des héros',
    head: 'Héros précédents',
    tail: 'Héros suivants',
  },
  en: {
    region: 'Heroes’ remaining movement and mana',
    head: 'Previous heroes',
    tail: 'More heroes',
  },
}
const heroes = Array.from({ length: 16 }, (_, index) => ({
  id: index + 1,
  index,
  name: index === 0 ? 'Sylvia' : 'Knight of the Western Gate ' + index,
  movement: 1500 - index * 75,
  mana: 8,
  manaLimit: 10,
}))
const setup = {
  mode: 'map',
  day: 8,
  turn: true,
  heroId: heroes[0].id,
  heroName: heroes[0].name,
  heroMana: heroes[0].mana,
  heroManaLimit: heroes[0].manaLimit,
  heroes,
  resources: [20, 45, 50, 20, 20, 20, 100000, 30],
}
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex')

function fixture(locale, count) {
  return `<!doctype html><html lang="${locale}">
  <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
  <link rel="stylesheet" href="/web/mobile.css"><link rel="stylesheet" href="/web/h3-theme.css">
  <link rel="stylesheet" href="/web/mobile-upgrade.css">
  <canvas id="canvas" width="800" height="600"></canvas>
  <script type="module">
    import { setLanguage } from '/web/i18n.mjs';
    setLanguage(${JSON.stringify(locale)});
    const model=${JSON.stringify({...setup, heroes: heroes.slice(0, count)})};
    function publish() { dispatchEvent(new CustomEvent('goonk-state',{detail:structuredClone(model)})); }
    window.Module={_vcmiOnlineRoomAction(){},_vcmiMobileEnable(){},_vcmiMobilePointer(){},_vcmiMobileCommand(opcode,index){
      if(opcode===4)fetch('/selection',{method:'POST',body:JSON.stringify({opcode,index})});
    }};
    window.addEventListener('goonk-mobile-mounted',publish,{once:true});
    await import('/web/mobile.mjs');
  </script>`
}

async function install(page, source, locale) {
  const errors = [], calls = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.route('**/*', (route) => {
    const request = new URL(route.request().url())
    if (request.origin !== origin) return route.abort()
    if (request.pathname === '/fixture')
      return route.fulfill({ contentType: 'text/html', body: fixture(locale, request.searchParams.has('short') ? 1 : 16) })
    if (request.pathname === '/selection') {
      const command = route.request().postDataJSON()
      calls.push(command)
      return route.fulfill({ json: { index: command.index } })
    }
    if (request.pathname === '/opfs-worker.js')
      return route.fulfill({
        contentType: 'text/javascript',
        body: 'export const opfsList=async()=>({}),opfsUnlink=async()=>{},opfsFlush=async()=>{};',
      })
    const file = resolve(source, '.' + decodeURIComponent(request.pathname))
    const mime = mimes[extname(file)]
    if (
      !mime ||
      !['web', 'mod'].some((folder) =>
        file.startsWith(resolve(source, folder) + sep),
      )
    )
      return route.abort()
    return route.fulfill({ contentType: mime, path: file })
  })
  return { errors, calls }
}

async function capture(page, roster) {
  await page.mouse.move(8, 100)
  let previous
  await expect
    .poll(async () => {
      const image = await roster.screenshot({
        animations: 'disabled',
        caret: 'hide',
      })
      const stable = Boolean(previous?.equals(image))
      previous = image
      return stable
    })
    .toBe(true)
  return previous
}

async function observe(browser, viewport, locale, source) {
  const page = await browser.newPage({
    viewport,
    hasTouch: true,
    reducedMotion: 'reduce',
  })
  try {
    const { errors, calls } = await install(page, source, locale)
    const labels = names[locale]
    const roster = page.getByRole('region', { name: labels.region, exact: true })
    await page.goto(origin + '/fixture?mobile=1&short=1')
    await expect(roster.getByRole('button', { name: /Sylvia/ })).toBeVisible()
    await expect(roster.getByRole('button', { name: labels.head, exact: true })).toHaveCount(0)
    await expect(roster.getByRole('button', { name: labels.tail, exact: true })).toHaveCount(0)
    const fits = await capture(page, roster)

    await page.goto(origin + '/fixture?mobile=1')
    const previous = roster.getByRole('button', { name: labels.head, exact: true })
    const next = roster.getByRole('button', { name: labels.tail, exact: true })
    await expect(previous).toBeDisabled()
    await expect(next).toBeEnabled()
    const overflow = await capture(page, roster)
    await next.press('Enter')
    await expect(previous).toBeEnabled()
    await previous.press('Enter')
    await expect(previous).toBeDisabled()
    assert.deepEqual(calls, [])
    assert.deepEqual(errors, [])
    return { fits, overflow }
  } finally {
    await page.close()
  }
}

const evidence = []
for (const [engine, driver] of Object.entries({ chromium, webkit })) {
  const browser = await launchForCapture(driver)
  try {
    for (const locale of Object.keys(names)) {
      for (const viewport of dimensions) {
        const expected = await observe(browser, viewport, locale, reference)
        const actual = await observe(browser, viewport, locale, workspace)
        for (const [state, pixels] of Object.entries(actual)) {
          const label = `${state}-${engine}-${locale}-${viewport.width}`
          await writeFile(
            join(output, `${label}-expected.png`),
            expected[state],
          )
          await writeFile(join(output, `${label}-actual.png`), pixels)
          const { changedPixels } = compareStorybookPixels(
            expected[state],
            pixels,
          )
          evidence.push({
            label,
            state,
            engine,
            locale,
            viewport,
            changedPixels,
            expectedSha256: sha(expected[state]),
            actualSha256: sha(pixels),
          })
        }
      }
    }
  } finally {
    await browser.close()
  }
}
await writeFile(
  join(output, 'comparison.json'),
  JSON.stringify(evidence, null, 2) + '\n',
)
assert.equal(evidence.length, 32)
assert.deepEqual(
  evidence.filter((pair) => pair.changedPixels !== 0),
  [],
)
