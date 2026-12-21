import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { extname, resolve } from 'node:path'
import { chromium, expect, webkit } from '../../tests/quality/node_modules/playwright/test.mjs'
import { launchForCapture } from './stable-capture.mjs'

const origin = 'http://localhost'
const fixture = `<!doctype html><meta charset="utf-8">
  <button id="mode" type="button" aria-pressed="false">Group extra actions</button>
  <footer id="dock" aria-label="Game actions">
    <button class="primary">Confirm</button><button id="save">Save game</button>
    <button id="archive">Open archive</button><button>Back</button>
  </footer>
  <script type="module">
    import { useActionDock } from '/web/ui/action-dock.mjs'
    import { setLanguage } from '/web/i18n.mjs'
    import { inspectActionDockRendererRoots } from '/web/ui/mui-runtime.mjs'
    setLanguage('en')
    const dock = document.getElementById('dock')
    const mode = document.getElementById('mode')
    const save = document.getElementById('save')
    const archive = document.getElementById('archive')
    let saveCount = 0
    let previousTrigger
    let previousHost
    const observe = () => {
      const trigger = dock.querySelector('.ui-overflow-trigger')
      const host = dock.querySelector('.ui-menu-mount')
      const roots = inspectActionDockRendererRoots()
      const observation = {
        trigger: !!trigger,
        host: !!host,
        rootCount: roots.length,
        hostRegistered: !!host && roots.includes(host),
        previousTriggerDetached: previousTrigger ? !previousTrigger.isConnected : null,
        previousHostDetached: previousHost ? !previousHost.isConnected : null,
        saveRetained: save.isConnected && document.getElementById('save') === save,
        archiveRetained: archive.isConnected && document.getElementById('archive') === archive,
        saveRole: save.getAttribute('role'),
        saveCount,
      }
      if (trigger) previousTrigger = trigger
      if (host) previousHost = host
      void window.recordDockObservation(observation)
    }
    const change = overflow => {
      useActionDock(dock, { limit: 3, overflow })
      mode.setAttribute('aria-pressed', String(overflow))
      observe()
    }
    save.addEventListener('click', () => { saveCount += 1; observe() })
    mode.addEventListener('click', () => change(mode.getAttribute('aria-pressed') !== 'true'))
    change(false)
  </script>`
const mime = { '.mjs': 'text/javascript', '.css': 'text/css' }

async function exercise(browser) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } })
  const observations = []
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.exposeFunction('recordDockObservation', observation => observations.push(observation))
  await page.route('**/*', route => {
    const url = new URL(route.request().url())
    if (url.origin !== origin) return route.abort()
    if (url.pathname === '/fixture') return route.fulfill({ contentType: 'text/html', body: fixture })
    if (!url.pathname.startsWith('/web/')) return route.fulfill({ status: 404 })
    return route.fulfill({ contentType: mime[extname(url.pathname)], path: resolve('.' + url.pathname) })
  })
  try {
    await page.goto(origin + '/fixture')
    const mode = page.getByRole('button', { name: 'Group extra actions' })
    const trigger = page.getByRole('button', { name: 'More actions', includeHidden: true })
    const menu = page.getByRole('menu', { includeHidden: true })
    const save = page.getByRole('button', { name: 'Save game' })
    await expect.poll(() => observations.length).toBe(1)
    assert.equal(observations[0].rootCount, 0)
    await expect(trigger).toHaveCount(0)
    for (const cycle of [1, 2, 3]) {
      await mode.press('Enter')
      await expect(trigger).toBeVisible()
      await expect.poll(() => observations.length).toBe(cycle * 3 - 1)
      const mounted = observations.at(-1)
      assert.equal(mounted.hostRegistered, true)
      assert.equal(mounted.rootCount, 1)
      assert.ok(mounted.saveRetained && mounted.archiveRetained)
      assert.equal(mounted.saveRole, 'menuitem')

      await trigger.press('Enter')
      await expect(menu.getByRole('menuitem', { name: 'Save game' })).toBeVisible()
      await page.keyboard.press('Escape')
      await expect(trigger).toBeFocused()
      await expect(trigger).toHaveAttribute('aria-expanded', 'false')

      await mode.press('Enter')
      await expect(trigger).toHaveCount(0)
      await expect(menu).toHaveCount(0)
      await expect(mode).toBeFocused()
      await expect.poll(() => observations.length).toBe(cycle * 3)
      const unmounted = observations.at(-1)
      assert.ok(!unmounted.trigger && !unmounted.host)
      assert.equal(unmounted.rootCount, 0)
      assert.ok(unmounted.previousTriggerDetached && unmounted.previousHostDetached)
      assert.ok(unmounted.saveRetained && unmounted.archiveRetained)
      assert.equal(unmounted.saveRole, null)
      await save.press('Enter')
      await expect.poll(() => observations.length).toBe(cycle * 3 + 1)
      assert.equal(observations.at(-1).saveCount, cycle)
    }
    assert.deepEqual(errors, [])
    return observations
  } finally {
    await page.close()
  }
}

const evidence = {}
for (const engine of [chromium, webkit]) {
  const browser = await launchForCapture(engine)
  try {
    evidence[engine.name()] = await exercise(browser)
  } finally {
    await browser.close()
  }
}
await writeFile(process.argv[2], JSON.stringify(evidence, null, 2) + '\n')
