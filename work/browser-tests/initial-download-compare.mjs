import '../../tests/quality/download-measurement.mts'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  chromium,
  expect,
  webkit,
} from '../../tests/quality/node_modules/playwright/test.mjs'
import { compareStorybookPixels } from '../../tests/quality/storybook-pixels.mts'
import { files, startFixture } from './initial-download-fixture.mjs'

const [workspace, reference, output] = process.argv.slice(2)
const engine = process.env.TEST_BROWSER ?? 'webkit'
const browsers = { chromium, webkit }
const browser = Object.hasOwn(browsers, engine) ? browsers[engine] : null
assert(browser, 'Use Chromium or WebKit for this comparison')
const viewports = [
  { width: 390, height: 844 },
  { width: 844, height: 390 },
  { width: 820, height: 1180 },
  { width: 1180, height: 820 },
]
const expectedMetadata = (file) => ({ size: file.size, hash: file.hash })
const firstFile = { [files[0].path]: expectedMetadata(files[0]) }
const bothFiles = Object.fromEntries(
  files.map((file) => [file.path, expectedMetadata(file)]),
)
const failure = 'Téléchargement impossible : Data/interrupted.bin (404)'
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex')

async function capture(page) {
  await page.mouse.move(-1, -1)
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

async function showTransfer(page, status, percentage, summary) {
  await expect(
    status.getByRole('heading', { name: 'Téléchargement du jeu', exact: true }),
  ).toBeVisible()
  const progress = status.getByRole('progressbar', {
    name: 'Progression totale',
    exact: true,
  })
  await expect
    .poll(async () => Number(await progress.getAttribute('aria-valuenow')))
    .toBeCloseTo(percentage, 1)
  await expect(status.getByText(summary, { exact: true })).toBeVisible()
  await expect(
    status.getByText(/^0 Ko\/s · 1 fichiers restants sur 2/),
  ).toBeVisible()
  await expect(status.getByRole('listitem')).toHaveCount(1)
}

async function runInstall(page, server) {
  const status = page.getByRole('status', { exact: true })
  await page.goto(server.url)
  await expect.poll(server.interruptedRequests).toBe(1)
  await showTransfer(page, status, 100 / 3, '33.3 % · 4 Ko / 12 Ko')
  const loading = await capture(page)

  server.fail()
  await expect(status).toHaveText(
    failure + ' — Recharge la page pour réessayer.',
  )
  await expect(status.getByRole('progressbar')).toHaveCount(0)
  await expect.poll(() => server.receipts.length).toBe(1)
  assert.deepEqual(server.receipts[0], {
    outcome: { error: failure },
    found: firstFile,
    index: firstFile,
  })
  assert.equal(server.interruptedRequests(), 1)
  const interrupted = await capture(page)

  await page.reload()
  await expect.poll(server.interruptedRequests).toBe(3)
  await showTransfer(page, status, 200 / 3, '66.7 % · 8 Ko / 12 Ko')
  await expect(status).toContainText('1 déjà présents')
  const resuming = await capture(page)
  server.finish()
  await expect(
    status.getByRole('heading', { name: 'Données prêtes', exact: true }),
  ).toBeVisible()
  await expect(status.getByRole('progressbar')).toHaveAttribute(
    'aria-valuenow',
    '100',
  )
  await expect(
    status.getByText('100.0 % · 12 Ko / 12 Ko', { exact: true }),
  ).toBeVisible()
  await expect.poll(() => server.receipts.length).toBe(2)
  assert.deepEqual(server.receipts[1], {
    outcome: { result: { downloaded: 8192, reused: 1, files: 2 } },
    found: bothFiles,
    index: bothFiles,
  })
  assert.deepEqual(
    server.requests.filter((item) => item.path === files[0].url),
    [{ path: files[0].url, status: 200, bytes: 4096 }],
  )
  assert.deepEqual(
    server.requests
      .filter((item) => item.path === files[1].url)
      .map((item) => item.status),
    [404, 503, 200],
  )
  return {
    images: { loading, interrupted, resuming },
    requests: server.requests,
    receipts: server.receipts,
    progress: [
      '33.3 % · 4 Ko / 12 Ko',
      '66.7 % · 8 Ko / 12 Ko',
      '100.0 % · 12 Ko / 12 Ko',
    ],
  }
}

async function sample(source, viewport) {
  const profile = await mkdtemp(join(tmpdir(), 'goonk-initial-download-'))
  const server = await startFixture(source)
  const context = await browser.launchPersistentContext(profile, {
    viewport,
    serviceWorkers: 'block',
    reducedMotion: 'reduce',
  })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  try {
    const evidence = await runInstall(page, server)
    assert.deepEqual(errors, [])
    assert.deepEqual(server.errors, [])
    return evidence
  } catch (error) {
    throw new Error(
      JSON.stringify({
        source,
        viewport,
        errors,
        serverErrors: server.errors,
        requests: server.requests,
        receipts: server.receipts,
      }),
      { cause: error },
    )
  } finally {
    await context.close()
    await server.close()
    await rm(profile, { recursive: true, force: true })
  }
}

async function record(key, before, after) {
  const expected = before.images[key.stage]
  const actual = after.images[key.stage]
  const name = `${key.engine}-${key.viewport.width}-${key.stage}`
  await writeFile(join(output, name + '-expected.png'), expected)
  await writeFile(join(output, name + '-actual.png'), actual)
  return {
    ...key,
    changedPixels: compareStorybookPixels(expected, actual).changedPixels,
    expectedSha256: hash(expected),
    actualSha256: hash(actual),
  }
}

const comparisons = []
const contracts = []
for (const viewport of viewports) {
  const before = await sample(reference, viewport)
  const after = await sample(workspace, viewport)
  const contract = {
    engine,
    viewport,
    before: {
      requests: before.requests,
      receipts: before.receipts,
      progress: before.progress,
    },
    after: {
      requests: after.requests,
      receipts: after.receipts,
      progress: after.progress,
    },
  }
  contracts.push(contract)
  await writeFile(
    join(output, 'contracts.json'),
    JSON.stringify(contracts, null, 2) + '\n',
  )
  for (const stage of Object.keys(after.images)) {
    comparisons.push(await record({ engine, viewport, stage }, before, after))
  }
}
await writeFile(
  join(output, 'comparisons.json'),
  JSON.stringify(comparisons, null, 2) + '\n',
)
await writeFile(
  join(output, 'contracts.json'),
  JSON.stringify(contracts, null, 2) + '\n',
)
assert.equal(comparisons.length, 12)
assert.equal(contracts.length, 4)
assert.ok(comparisons.every(({ changedPixels }) => changedPixels === 0))
