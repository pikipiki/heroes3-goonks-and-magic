import { findBrowserModuleFile } from '../../scripts/browser-module-resolution.mts'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'
import { extname, join } from 'node:path'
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
const phrases = {
  fr: {
    help: 'Où le supprimer dans les réglages ?',
    link: 'Aide Apple iPhone',
    clear: 'Libérer l’espace du jeu',
    confirm: 'Oui, supprimer les fichiers du jeu',
    cancel: 'Annuler',
    pending: /Suppression des fichiers du jeu/,
    unavailable: /stockage du jeu est indisponible/,
  },
  en: {
    help: 'Where can I remove it in settings?',
    link: 'Apple iPhone help',
    clear: 'Free up game storage',
    confirm: 'Yes, delete game files',
    cancel: 'Cancel',
    pending: /Deleting game files/,
    unavailable: /Game storage is unavailable/,
  },
}
const mime = {
  '.mjs': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
}
const storageTransport = `
  const unavailable = new URL(location.href).searchParams.has('unavailable')
  const fixture = new Map([['Data/game.bin',8192],['Saves/keep.vsgm1',2048]])
  export async function opfsList(root) {
    if (unavailable) throw Error('Fixture storage unavailable')
    return Object.fromEntries([...fixture].map(([file,length]) => [root+'/'+file,{length}]))
  }
  export async function opfsUnlink(root,file) {
    if (file !== 'Data/game.bin') throw Error('Unexpected storage request')
    const result = await fetch('/fixture-delete')
    if (!result.ok) throw Error('Fixture deletion rejected')
    fixture.delete(file)
  }
  export async function opfsFlush() {}
`

async function prepare(page, source, locale, deleted, calls) {
  await silenceTestAudio(page)
  await page.addInitScript((language) => {
    localStorage.setItem('heroes-goonk.language', language)
  }, locale)
  await page.route('**/*', async (route) => {
    const url = new URL(route.request().url())
    if (url.origin !== origin) return route.abort()
    if (url.pathname === '/fixture-delete') {
      calls.push(url.pathname)
      await deleted
      return route.fulfill({ status: 204 })
    }
    if (url.pathname === '/opfs-worker.js') {
      return route.fulfill({
        contentType: 'text/javascript',
        body: storageTransport,
      })
    }
    if (url.pathname === '/storage.html') {
      return route.fulfill({
        contentType: 'text/html',
        path: join(source, 'web/storage.html'),
      })
    }
    if (!url.pathname.startsWith('/web/')) return route.fulfill({ status: 404 })
    try {
      return await route.fulfill({
        contentType: mime[extname(url.pathname)],
        path: findBrowserModuleFile(source, url.pathname.slice(1)),
      })
    } catch (error) {
      if (error.code !== 'ENOENT') throw error
      return route.fulfill({ status: 404 })
    }
  })
}

async function stableCapture(page) {
  await page.getByText('localhost', { exact: true }).click()
  await page.waitForFunction(() =>
    document
      .getAnimations()
      .every(
        (animation) =>
          animation.playState !== 'running' ||
          animation.effect?.getTiming().iterations === Infinity,
      ),
  )
  return page.screenshot({ animations: 'disabled', caret: 'hide' })
}

function describeCaptures({
  helpImage,
  confirmationImage,
  progressImage,
  unavailableImage,
}) {
  return [
    {
      state: 'help',
      image: helpImage,
      checks: ['opens', 'unmounts', 'focus', 'single-reopen'],
    },
    {
      state: 'confirmation',
      image: confirmationImage,
      checks: [
        'confirm-focus',
        'cancel-unmounts',
        'focus-restored',
        'cancel-no-request',
      ],
    },
    {
      state: 'progress',
      image: progressImage,
      checks: [
        'both-actions-disabled',
        'one-fixture-deletion',
        'confirmation-unmounted',
      ],
    },
    {
      state: 'unavailable',
      image: unavailableImage,
      checks: ['failure-announced', 'delete-disabled', 'no-page-error'],
    },
  ]
}

async function sample(page, source, locale) {
  const language = phrases[locale]
  const { promise, resolve: finishDelete } = Promise.withResolvers()
  const calls = []
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  await prepare(page, source, locale, promise, calls)
  const capture = () => stableCapture(page)
  const help = page.getByRole('button', { name: language.help })
  const clear = page.getByRole('button', { name: language.clear })
  const confirm = page.getByRole('button', { name: language.confirm })
  const cancel = page.getByRole('button', { name: language.cancel })
  const status = page.getByRole('status')
  const guideLink = page.getByRole('link', {
    name: language.link,
    includeHidden: true,
  })
  try {
    await page.goto(origin + '/storage.html')
    await expect(clear).toBeEnabled()
    await expect(help).toHaveAttribute('aria-expanded', 'false')
    await expect(guideLink).toHaveCount(0)
    await help.press('Enter')
    await expect(help).toHaveAttribute('aria-expanded', 'true')
    await expect(guideLink).toBeVisible()
    const helpImage = await capture()
    await help.press('Enter')
    await expect(guideLink).toHaveCount(0)
    await expect(help).not.toHaveAttribute('aria-controls', /.+/)
    await expect(help).toBeFocused()
    await help.press('Enter')
    await expect(guideLink).toHaveCount(1)
    await help.press('Enter')
    await expect(guideLink).toHaveCount(0)

    await clear.press('Enter')
    await expect(confirm).toBeFocused()
    const confirmationImage = await capture()
    await cancel.press('Enter')
    await expect(confirm).toHaveCount(0)
    await expect(clear).toBeFocused()
    assert.equal(calls.length, 0)
    await clear.press('Enter')
    const receipt = page.waitForRequest(origin + '/fixture-delete')
    await confirm.press('Enter')
    await receipt
    await expect(confirm).toBeDisabled()
    await expect(cancel).toBeDisabled()
    await expect(status).toHaveText(language.pending)
    const progressImage = await capture()
    finishDelete()
    await expect(confirm).toHaveCount(0)
    await expect(clear).toBeDisabled()
    assert.deepEqual(calls, ['/fixture-delete'])

    await page.goto(origin + '/storage.html?unavailable=1')
    await expect(status).toHaveText(language.unavailable)
    await expect(clear).toBeDisabled()
    const unavailableImage = await capture()
    assert.deepEqual(errors, [])
    return describeCaptures({
      helpImage,
      confirmationImage,
      progressImage,
      unavailableImage,
    })
  } finally {
    finishDelete()
  }
}

const digest = (data) => createHash('sha256').update(data).digest('hex')
const report = []
await mkdir(output, { recursive: true })
for (const [engineName, engine] of Object.entries({ chromium, webkit })) {
  const browser = await launchForCapture(engine)
  try {
    for (const locale of Object.keys(phrases)) {
      for (const viewport of viewports) {
        const captures = []
        for (const source of [reference, workspace]) {
          const page = await browser.newPage({
            viewport,
            reducedMotion: 'reduce',
            hasTouch: true,
          })
          try {
            captures.push(await sample(page, source, locale))
          } finally {
            await page.close()
          }
        }
        const [expected, actual] = captures
        for (const [index, result] of actual.entries()) {
          const baseline = expected[index]
          assert.equal(baseline.state, result.state)
          const prefix = `${engineName}-${locale}-${viewport.width}-${result.state}`
          const comparison = compareStorybookPixels(
            baseline.image,
            result.image,
          )
          await writeFile(
            join(output, prefix + '-expected.png'),
            baseline.image,
          )
          await writeFile(join(output, prefix + '-actual.png'), result.image)
          report.push({
            engineName,
            locale,
            viewport,
            state: result.state,
            checks: result.checks,
            changedPixels: comparison.changedPixels,
            referenceSHA256: digest(baseline.image),
            candidateSHA256: digest(result.image),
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
  JSON.stringify(report, null, 2) + '\n',
)
assert.equal(report.length, 64)
assert.ok(report.every(({ changedPixels }) => changedPixels === 0))
