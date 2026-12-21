import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { extname, resolve } from 'node:path'
import { chromium, expect, webkit } from '../../tests/quality/node_modules/playwright/test.mjs'
import { launchForCapture } from './stable-capture.mjs'

const origin = 'http://localhost'
const fixture = `<!doctype html><meta charset="utf-8">
  <main><div class="mobile-play"></div><button id="grimoire" type="button" aria-pressed="true">Toggle spellbook</button></main>
  <script type="module">
    import {createBattleLastSpell} from '/web/ui/battle-last-spell.mjs'
    import {inspectLastSpellRendererRoots} from '/web/ui/mui-runtime.mjs'
    const main = document.querySelector('main')
    const button = document.getElementById('grimoire')
    const banner = createBattleLastSpell(main)
    const identities = new WeakMap()
    let serial = 0
    let openingBook = true
    let previous
    const battle = {mode:'battle'}
    const observe = () => {
      const owned = Array.from(main.querySelectorAll('.ui-battle-last-spell'))
      const rendererRoots = inspectLastSpellRendererRoots()
      const host = owned[0]
      if (host && !identities.has(host)) identities.set(host, ++serial)
      const observation = {
        owned: owned.length,
        connected: host?.isConnected ?? false,
        identity: identities.get(host) ?? null,
        previousDetached: previous ? !previous.isConnected : null,
        roots: rendererRoots.length,
        rendererOwnsHost: !!host && rendererRoots.includes(host),
        focusRestored: document.activeElement === button,
        pressed: button.getAttribute('aria-pressed'),
        status: host?.querySelector('[role=status]')?.textContent ?? null,
      }
      if (host) previous = host
      void window.recordLastSpellObservation(observation)
    }
    banner.update({...battle, battleCamera:{kind:'spell',sequence:1,label:'Magic Arrow'}})
    banner.update({mode:'spellbook'},{inBattle:true})
    observe()
    button.addEventListener('click', () => {
      openingBook = !openingBook
      button.setAttribute('aria-pressed', String(openingBook))
      banner.update(openingBook ? {mode:'spellbook'} : battle, {inBattle:true})
      observe()
    })
  </script>`
const mime = { '.mjs': 'text/javascript', '.css': 'text/css' }

async function exercise(browser) {
  const page = await browser.newPage()
  const observations = []
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.exposeFunction('recordLastSpellObservation', observation => observations.push(observation))
  await page.route('**/*', route => {
    const url = new URL(route.request().url())
    if (url.origin !== origin) return route.abort()
    if (url.pathname === '/fixture') return route.fulfill({ contentType: 'text/html', body: fixture })
    if (!url.pathname.startsWith('/web/')) return route.fulfill({ status: 404 })
    return route.fulfill({ contentType: mime[extname(url.pathname)], path: resolve('.' + url.pathname) })
  })
  try {
    await page.goto(origin + '/fixture')
    const trigger = page.getByRole('button', { name: 'Toggle spellbook' })
    const status = page.getByRole('status', { includeHidden: true })
    await expect.poll(() => observations.length).toBe(1)
    await expect(status).toHaveCount(0)
    assert.equal(observations[0].roots, 0)
    for (const cycle of [1, 2, 3]) {
      await trigger.press('Enter')
      await expect(status).toHaveCount(1)
      await expect(status).toContainText('Magic Arrow')
      await expect.poll(() => observations.length).toBe(cycle * 2)
      const opened = observations.at(-1)
      assert.equal(opened.owned, 1)
      assert.equal(opened.connected, true)
      assert.equal(opened.roots, 1)
      assert.equal(opened.rendererOwnsHost, true)
      assert.equal(opened.identity, cycle)
      assert.equal(opened.pressed, 'false')

      await trigger.press('Enter')
      await expect(status).toHaveCount(0)
      await expect(trigger).toBeFocused()
      await expect.poll(() => observations.length).toBe(cycle * 2 + 1)
      const closed = observations.at(-1)
      assert.equal(closed.owned, 0)
      assert.equal(closed.roots, 0)
      assert.equal(closed.previousDetached, true)
      assert.equal(closed.focusRestored, true)
      assert.equal(closed.pressed, 'true')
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
