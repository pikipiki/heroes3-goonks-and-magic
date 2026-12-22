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
const selected = process.env.CAMPAIGN_SINGLE_RETRY === '1'
const viewports = [
  { width: 320, height: 568 },
  { width: 716, height: 279 },
  { width: 820, height: 1180 },
  { width: 1180, height: 820 },
]
const phrases = {
  fr: {
    quantity: 'Combien ?',
    pending: 'Réponse de campagne',
    score: 'Victoire !',
    name: 'Nom',
    reply: 'Réponse reçue',
    save: '✓ Enregistrer le score',
    confirm: '✓ Valider',
  },
  en: {
    quantity: 'How many?',
    pending: 'Campaign answer',
    score: 'Victory!',
    name: 'Name',
    reply: 'Answer received',
    save: '✓ Save score',
    confirm: '✓ Confirm',
  },
}

function fixture(locale, state, acknowledgement) {
  return `<!doctype html><html class="goonk-mobile" lang="${locale}">
    <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
    <link rel="stylesheet" href="/web/mobile.css"><link rel="stylesheet" href="/web/h3-theme.css">
    <link rel="stylesheet" href="/web/mobile-upgrade.css"><link rel="stylesheet" href="/web/mobile-refinement.css">
    <section id="mobile-viewport"><main id="mobile-app" data-mode="dialog">
      <div class="mobile-play"><canvas id="mobile-scene" width="800" height="600"></canvas></div>
    </main></section>
    <script type="module">
      import { setLanguage } from '/web/i18n.mjs'
      import { createDialogPresentation } from '/web/dialog-presentation.mjs'
      setLanguage(${JSON.stringify(locale)})
      const root = document.getElementById('mobile-app')
      const canvas = document.getElementById('mobile-scene')
      const renderer = createDialogPresentation({root, command() {}, pointer() {}})
      const memory = new Uint8Array(4096)
      const decoder = new TextDecoder()
      window.Module = {
        HEAPU8: memory, _malloc: () => 8, _free: () => {},
        _vcmiMobileCampaignDraft() {},
        _vcmiMobileCampaignReply(queryId, selection, start) {
          const text = decoder.decode(memory.slice(start, memory.indexOf(0, start)))
          renderer.update({mode:'map',campaignPending:true})
          fetch('/engine/reply',{method:'POST',body:JSON.stringify({queryId,selection,text})})
            .then((response) => response.json())
            .then((message) => {
              if (message.accepted) {
                renderer.update({
                  mode:'dialog',dialogKind:'message',
                  dialogPresentation:{title:${JSON.stringify(acknowledgement)},lines:[],choices:[]},
                })
              }
            })
        },
      }
      renderer.update(${JSON.stringify(state)})
      function paint() {
        renderer.paint(canvas)
        requestAnimationFrame(paint)
      }
      requestAnimationFrame(paint)
    </script>`
}

const contentTypes = {
  '.mjs': 'text/javascript',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
}
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex')

function scenario(kind, names) {
  if (kind === 'numeric-answer') {
    return {
      state: {
        mode: 'dialog',
        dialogKind: 'source-campaign',
        dialogPresentation: {
          queryId: 31,
          title: names.pending,
          lines: [],
          choices: [],
          scriptDialog: {
            kind: 'extended',
            queryId: 31,
            inputLabel: names.quantity,
            choices: [],
            canCancel: true,
          },
        },
      },
      title: names.pending,
      input: names.quantity,
      value: '29',
      queryId: 31,
    }
  }
  return {
    state: {
      mode: 'dialog',
      dialogKind: 'high-score',
      dialogPresentation: {
        queryId: 43,
        scriptDialog: {
          kind: 'extended',
          queryId: 43,
          inputLabel: 'Name',
          initialText: 'Player',
          canCancel: true,
          selection: 0,
        },
      },
      highScore: {
        queryId: 43,
        name: 'Dragon Pass',
        won: true,
        score: 235,
        days: 48,
        playerName: 'Player',
      },
    },
    title: names.score,
    input: names.name,
    value: 'Catherine Ironfist',
    queryId: 43,
  }
}

async function setup(page, source, locale, example) {
  const calls = []
  const errors = []
  let acknowledge
  const ack = new Promise((complete) => {
    acknowledge = complete
  })
  page.on('pageerror', (error) => errors.push(error.message))
  await silenceTestAudio(page)
  await page.route('**/*', async (route) => {
    const request = route.request()
    const { origin: sourceOrigin, pathname } = new URL(request.url())
    if (sourceOrigin !== origin) return route.abort()
    if (pathname === '/fixture') {
      return route.fulfill({
        contentType: 'text/html',
        body: fixture(locale, example.state, phrases[locale].reply),
      })
    }
    if (pathname === '/engine/reply' && request.method() === 'POST') {
      calls.push(request.postDataJSON())
      await ack
      return route.fulfill({ json: { accepted: true } })
    }
    const mime = contentTypes[extname(pathname)]
    if (!pathname.startsWith('/web/') || !mime)
      return route.fulfill({ status: 404 })
    return route.fulfill({
      contentType: mime,
      path: resolve(source, '.' + pathname),
    })
  })
  await page.goto(origin + '/fixture')
  return { acknowledge, calls, errors }
}

async function stableCapture(capture) {
  let retained
  await expect
    .poll(async () => {
      const next = await capture()
      if (retained?.equals(next)) return true
      retained = next
      return false
    })
    .toBe(true)
  return retained
}

async function sample(page, source, locale, kind) {
  const example = scenario(kind, phrases[locale])
  const server = await setup(page, source, locale, example)
  try {
    assert.deepEqual(server.errors, [])
    const dialog = page.getByRole('dialog', {
      name: example.title,
      exact: true,
    })
    const answer = dialog.getByRole('textbox', {
      name: example.input,
      exact: true,
    })
    await answer.fill(example.value)
    await expect(answer).toHaveValue(example.value)
    const action =
      kind === 'numeric-answer' ? phrases[locale].confirm : phrases[locale].save
    await dialog.getByRole('button', { name: action, exact: true }).click()
    await expect.poll(() => server.calls.length).toBe(1)
    await expect(dialog).toBeVisible()
    await expect(answer).toBeDisabled()
    await expect(answer).toHaveValue(example.value)
    const screenshot = () =>
      page.screenshot({ animations: 'disabled', caret: 'hide' })
    const pending = selected
      ? await stableCapture(screenshot)
      : await screenshot()
    server.acknowledge()
    await expect(dialog).toHaveCount(0)
    await expect(
      page.getByRole('heading', { name: phrases[locale].reply, exact: true }),
    ).toBeVisible()
    const accepted = await page.screenshot({
      animations: 'disabled',
      caret: 'hide',
    })
    assert.deepEqual(server.calls, [
      { queryId: example.queryId, selection: 0, text: example.value },
    ])
    assert.deepEqual(server.errors, [])
    return { pending, accepted }
  } catch (error) {
    throw new Error(
      JSON.stringify({
        kind,
        locale,
        viewport: page.viewportSize(),
        errors: server.errors,
        calls: server.calls,
      }),
      { cause: error },
    )
  } finally {
    server.acknowledge()
  }
}

async function runPair(browser, viewport, locale, kind) {
  const images = []
  for (const source of [reference, workspace]) {
    const page = await browser.newPage({
      viewport,
      reducedMotion: 'reduce',
      hasTouch: true,
    })
    try {
      images.push(await sample(page, source, locale, kind))
    } finally {
      await page.close()
    }
  }
  return images
}

const checks = {
  pending: [
    'typed-value-retained',
    'inputs-disabled',
    'one-exact-native-request',
  ],
  accepted: ['previous-dialog-removed', 'native-acknowledgement-visible'],
}
const evidence = []
for (const [engine, driver] of Object.entries({ chromium, webkit })) {
  if (selected && engine !== 'webkit') continue
  const browser = await launchForCapture(driver)
  try {
    for (const locale of Object.keys(phrases)) {
      for (const viewport of viewports) {
        if (selected && (locale !== 'fr' || viewport.width !== 1180)) continue
        for (const kind of ['numeric-answer', 'save-score']) {
          if (selected && kind !== 'numeric-answer') continue
          const [before, after] = await runPair(browser, viewport, locale, kind)
          for (const [state, actual] of Object.entries(after)) {
            if (selected && state !== 'pending') continue
            const expected = before[state]
            const key = `${engine}-${locale}-${viewport.width}-${kind}-${state}`
            await writeFile(join(output, key + '-expected.png'), expected)
            await writeFile(join(output, key + '-actual.png'), actual)
            const { changedPixels } = compareStorybookPixels(expected, actual)
            const entry =
              kind === 'numeric-answer'
                ? 'campaign-dialog-form'
                : 'high-score-presentation'
            evidence.push({
              entry,
              engine,
              locale,
              viewport,
              kind,
              state,
              changedPixels,
              assertions: checks[state],
              expectedSha256: hash(expected),
              actualSha256: hash(actual),
            })
          }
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
assert.equal(evidence.length, selected ? 1 : 64)
assert.ok(evidence.every(({ changedPixels }) => changedPixels === 0))
