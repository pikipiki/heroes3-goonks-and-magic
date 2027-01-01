import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { EventEmitter, once } from 'node:events'
import { writeFile } from 'node:fs/promises'
import { setImmediate as nextTurn } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import { chromium, webkit } from 'playwright-core'
import { silenceTestAudio } from './silent-audio.mts'

import type { Page } from 'playwright-core'
import type { ProgressCall } from './storage-progress-e2e.types.mts'

const origin = 'http://127.0.0.1:8767'
const dialogSource = fileURLToPath(
  new URL('../vcmi-wasm/lib/html5/dialogs.js', import.meta.url),
)

const driver = `<!doctype html><body><script src="/dialogs.js"></script><script type="module">
for(;;){
 const {target,values}=await nextProgressStep();
 reportProgressStep(target==='name'?getFileNameOnly(...values):fsSyncProgress[target](...values));
}
</script>`

async function connectProgress(page: Page): Promise<ProgressCall> {
  const steps = new EventEmitter()
  page.on('pageerror', (error) => steps.emit('error', error))
  await page.exposeFunction('nextProgressStep', async () => {
    const payload: unknown[] = await once(steps, 'step')
    if (payload[0] === undefined) {
      throw new Error('Missing storage progress step')
    }

    const [step] = payload
    return step
  })
  await page.exposeFunction('reportProgressStep', (result: unknown) =>
    steps.emit('done', result),
  )
  return async (target, ...values) => {
    while (!steps.listenerCount('step')) await nextTurn()
    const done: Promise<unknown[]> = once(steps, 'done')
    steps.emit('step', { target, values })
    const [result] = await done
    return result
  }
}

async function exerciseProgress(page: Page, call: ProgressCall): Promise<void> {
  assert.deepEqual(
    [
      await call('name', undefined),
      await call('name', '/home/web_user/Saves/checkpoint.dat'),
      await call('name', 'checkpoint.dat'),
    ],
    ['', 'checkpoint.dat', 'checkpoint.dat'],
  )
  const overlay = page.getByRole('dialog')
  const shown = (text: string) =>
    overlay.getByText(text, { exact: true }).isVisible()
  assert.equal(await overlay.count(), 0)
  await call('begin')
  await page.clock.runFor(500)
  assert.equal(await overlay.count(), 0)
  await call('finish')
  await page.clock.runFor(700)
  assert.equal(await overlay.count(), 0)

  await call('begin')
  await page.clock.runFor(500)
  await call('begin')
  await page.clock.runFor(600)
  assert.equal(await overlay.count(), 0)
  await page.clock.runFor(500)
  assert.equal(await overlay.count(), 1)
  assert(await shown('Collecting changes'))
  assert(await shown('0%'))
  await call('update', 35, 'local', '/home/web_user/Saves/save.dat')
  assert(await shown('Mounting file system'))
  assert(await shown('save.dat'))
  assert(await shown('35%'))
  await call('update', 110, 'remote', 'checkpoint.dat')
  assert(await shown('Flushing data to disk'))
  assert(await shown('checkpoint.dat'))
  assert(await shown('100%'))
  await call('update', 'unknown', 'remote', '')
  assert.equal(await overlay.getByText(/\.dat$/).count(), 0)
  assert(await shown('0%'))
  await call('finish')
  assert.equal(await overlay.count(), 0)
  assert.equal(await page.getByText('100%', { exact: true }).count(), 1)
}

for (const [browserName, engine] of Object.entries({ chromium, webkit })) {
  const browser = await engine.launch({ headless: true })
  try {
    const page = await browser.newPage()
    await silenceTestAudio(page)
    await page.route(origin + '/', (route) =>
      route.fulfill({ contentType: 'text/html', body: driver }),
    )
    await page.route(origin + '/dialogs.js', (route) =>
      route.fulfill({
        path: dialogSource,
        contentType: 'text/javascript',
      }),
    )
    const call = await connectProgress(page)
    await page.clock.install()
    const output =
      browserName === 'chromium' && process.env.STORAGE_PROGRESS_COVERAGE
    if (output) await page.coverage.startJSCoverage()
    await page.goto(origin)
    await exerciseProgress(page, call)
    if (output) {
      const coverage = await page.coverage.stopJSCoverage()
      const result = coverage.find(({ url }) => url === origin + '/dialogs.js')
      assert(
        result?.functions.some(({ ranges }) =>
          ranges.some(({ count }) => count > 0),
        ),
      )
      if (result === undefined) {
        throw new Error('Missing dialog coverage')
      }
      const { source, ...ranges } = result
      if (source === undefined) {
        throw new Error('Missing dialog source')
      }
      const sourceSha256 = createHash('sha256').update(source).digest('hex')
      await writeFile(
        output,
        JSON.stringify({ ...ranges, sourceSha256 }, null, 2),
      )
    }
    console.log(`PASS ${browserName} storage progress, cancellation and reset`)
  } finally {
    await browser.close()
  }
}
