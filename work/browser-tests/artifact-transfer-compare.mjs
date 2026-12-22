import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { writeFile } from 'node:fs/promises'
import { extname, join, resolve } from 'node:path'
import {
  chromium,
  expect,
  webkit,
} from '../../tests/quality/node_modules/playwright/test.mjs'
import { compareStorybookPixels } from '../../tests/quality/storybook-pixels.mjs'
import { silenceTestAudio } from './silent-audio.mjs'
import { launchForCapture } from './stable-capture.mjs'

const [workspace, reference, output] = process.argv.slice(2)
const origin = 'http://localhost'
const viewports = [
  { width: 320, height: 568 },
  { width: 716, height: 279 },
  { width: 820, height: 1180 },
  { width: 1180, height: 820 },
]
const visualStages = ['deselected', 'pending', 'refused', 'confirmed']
const words = {
  fr: {
    item: 'Hache du centaure',
    blocker: 'Bouclier du nain',
    destination: 'Christian, Déposer dans le sac',
    confirm: 'Confirmer le transfert',
    pending: 'Transfert en cours…',
    reset: 'Désélection',
    refused: 'Transfert non confirmé. Réessaie.',
    confirmed: 'Transfert terminé.',
  },
  en: {
    item: 'Centaur Axe',
    blocker: 'Dwarf Shield',
    destination: 'Christian, Place in backpack',
    confirm: 'Confirm transfer',
    pending: 'Transferring…',
    reset: 'Deselect',
    refused: 'Transfer not confirmed. Retry.',
    confirmed: 'Transfer complete.',
  },
}
const sourceSlot = { slot: 3, backpack: false }
const destinationSlot = { slot: 19, backpack: true }
const blockingSlot = { slot: 4, backpack: false, id: 501, icon: 13 }
const army = {
  needsLastStack: true,
  slots: [{ id: 1, name: 'Pikeman', count: 6 }],
}
const request = [92, 0, 3, 19, 111, -1]
function snapshots(names) {
  const item = {
    ...sourceSlot,
    id: 111,
    icon: 7,
    name: names.item,
    destinations: [19],
  }
  const blocker = { ...blockingSlot, name: names.blocker }
  const source = {
    id: 21,
    name: 'Sylvia',
    owned: true,
    army,
    slots: [item, destinationSlot],
  }
  const destination = {
    id: 24,
    name: 'Christian',
    owned: false,
    army,
    slots: [blocker, destinationSlot],
  }
  const state = (heroes) => ({
    mode: 'hero-exchange',
    turn: true,
    heroExchange: { heroes },
  })
  return {
    initial: state([source, destination]),
    refused: state([
      { ...source, army: { ...army, slots: [{ ...army.slots[0], count: 7 }] } },
      destination,
    ]),
    confirmed: state([
      { ...source, slots: [sourceSlot, destinationSlot] },
      {
        ...destination,
        slots: [
          blocker,
          { ...destinationSlot, id: item.id, icon: item.icon, name: item.name },
          { slot: 20, backpack: true },
        ],
      },
    ]),
  }
}

const fileTypes = {
  '.mjs': 'text/javascript',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
}
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex')

function fixture(locale) {
  const sheets = [
    'mobile',
    'battle-result',
    'game-menu',
    'h3-theme',
    'session-recovery',
    'mobile-upgrade',
    'hero-exchange',
  ]
    .map((name) => `<link rel="stylesheet" href="/web/${name}.css">`)
    .join('')
  return `<!doctype html><html lang="${locale}">
    <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
    ${sheets}<canvas id="canvas" width="800" height="600"></canvas>
    <script>
      const states = ${JSON.stringify(snapshots(words[locale]))}
      const receive = (next) => dispatchEvent(new CustomEvent('goonk-state', {detail:next}))
      addEventListener('goonk-mobile-mounted', () => receive(states.initial), {once:true})
      window.Module = {
        _vcmiOnlineRoomAction(){}, _vcmiMobileEnable(){}, _vcmiMobilePointer(){},
        _vcmiMobileCommand(...args) {
          if (args[0] !== 92) return
          fetch('/engine/acknowledge',{method:'POST',body:JSON.stringify(args)})
            .then((response) => response.json())
            .then((ack) => {if (states[ack.result]) receive(states[ack.result])})
        },
      }
    </script><script type="module">
      import {setLanguage} from '/web/i18n.mjs'
      setLanguage(${JSON.stringify(locale)})
      await import('/web/mobile.mjs')
    </script></html>`
}

async function setup(page, source, locale) {
  await silenceTestAudio(page)
  await page.clock.install()
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  const requests = []
  const responses = []
  const acknowledge = (result) => responses.shift()(result)
  await page.route('**/*', async (route) => {
    const { pathname } = new URL(route.request().url())
    if (pathname === '/fixture') {
      return route.fulfill({ contentType: 'text/html', body: fixture(locale) })
    }
    if (pathname === '/engine/acknowledge') {
      requests.push(route.request().postDataJSON())
      const result = await new Promise((complete) => responses.push(complete))
      return route.fulfill({ json: { result } })
    }
    const mime = fileTypes[extname(pathname)]
    if (!pathname.startsWith('/web/') || !mime)
      return route.fulfill({ status: 404 })
    return route.fulfill({
      contentType: mime,
      path: resolve(source, '.' + pathname),
    })
  })
  await page.goto(origin + '/fixture?mobile=1')
  return { acknowledge, requests, errors }
}

async function stableCapture(page) {
  let retained
  await expect
    .poll(async () => {
      const bytes = await page.screenshot({
        animations: 'disabled',
        caret: 'hide',
      })
      if (retained?.equals(bytes)) return true
      retained = bytes
      return false
    })
    .toBe(true)
  return retained
}

async function capture(browser, source, viewport, locale) {
  const page = await browser.newPage({
    viewport,
    hasTouch: true,
    reducedMotion: 'reduce',
  })
  const fixture = await setup(page, source, locale)
  const names = words[locale]
  try {
    const recipient = page.getByRole('button', {
      name: names.destination,
      exact: true,
    })
    const belonging = (hero) =>
      page.getByRole('button', { name: hero + ', ' + names.item, exact: true })
    const original = belonging('Sylvia')
    const transferred = belonging('Christian')
    const confirm = page.getByRole('button', {
      name: names.confirm,
      exact: true,
    })
    const selectDestination = async () => {
      await original.tap()
      await expect(
        page.getByRole('button', { name: 'Christian, ' + names.blocker }),
      ).toBeDisabled()
      await recipient.tap()
      await expect(confirm).toBeEnabled()
    }
    await selectDestination()
    await page.getByRole('button', { name: names.reset, exact: true }).tap()
    await expect(recipient).toHaveCount(0)
    await expect(original).toBeEnabled()
    assert.deepEqual(fixture.requests, [])
    const deselected = await stableCapture(page)

    await selectDestination()
    await confirm.tap()
    await expect.poll(() => fixture.requests.length).toBe(1)
    await expect(
      page.getByRole('button', { name: names.pending, exact: true }),
    ).toBeDisabled()
    await expect(original).toBeDisabled()
    const pending = await stableCapture(page)
    fixture.acknowledge('refused')
    await page.clock.fastForward(8001)
    await expect(page.getByText(names.refused, { exact: true })).toBeVisible()
    await expect(confirm).toBeEnabled()
    await expect(original).toBeEnabled()
    await expect(transferred).toHaveCount(0)
    const refused = await stableCapture(page)

    await confirm.tap()
    await expect.poll(() => fixture.requests.length).toBe(2)
    fixture.acknowledge('confirmed')
    await expect(page.getByText(names.confirmed, { exact: true })).toBeVisible()
    await expect(original).toHaveCount(0)
    await expect(transferred).toBeEnabled()
    const confirmed = await stableCapture(page)
    assert.deepEqual(fixture.requests, [request, request])
    assert.deepEqual(fixture.errors, [])
    return {
      deselected,
      pending,
      refused,
      confirmed,
      requests: fixture.requests,
    }
  } catch (error) {
    throw new Error(
      JSON.stringify({
        source,
        viewport,
        locale,
        errors: fixture.errors,
        requests: fixture.requests,
      }),
      { cause: error },
    )
  } finally {
    await page.close()
  }
}

const evidence = []
const contracts = []
for (const [engine, driver] of Object.entries({ chromium, webkit })) {
  const browser = await launchForCapture(driver)
  try {
    for (const locale of ['fr', 'en']) {
      for (const viewport of viewports) {
        const previous = await capture(browser, reference, viewport, locale)
        const current = await capture(browser, workspace, viewport, locale)
        contracts.push({
          engine,
          locale,
          viewport,
          expected: previous.requests,
          actual: current.requests,
        })
        for (const stage of visualStages) {
          const key = `${engine}-${locale}-${viewport.width}-${stage}`
          await writeFile(join(output, key + '-expected.png'), previous[stage])
          await writeFile(join(output, key + '-actual.png'), current[stage])
          evidence.push({
            engine,
            locale,
            viewport,
            stage,
            changedPixels: compareStorybookPixels(
              previous[stage],
              current[stage],
            ).changedPixels,
            expectedSha256: hash(previous[stage]),
            actualSha256: hash(current[stage]),
          })
        }
      }
    }
  } finally {
    await browser.close()
  }
}
await writeFile(
  join(output, 'comparisons.json'),
  JSON.stringify(evidence, null, 2) + '\n',
)
await writeFile(
  join(output, 'contracts.json'),
  JSON.stringify(contracts, null, 2) + '\n',
)
assert.equal(evidence.length, 64)
assert.ok(evidence.every(({ changedPixels }) => changedPixels === 0))
