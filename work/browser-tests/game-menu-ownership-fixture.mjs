import { extname, resolve } from 'node:path'
import { silenceTestAudio } from './silent-audio.mjs'

const mimeTypes = {
  '.mjs': 'text/javascript',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.json': 'application/json',
}
function fixture(locale, state) {
  const sheets = [
    'mobile',
    'game-menu',
    'h3-theme',
    'session-recovery',
    'mobile-upgrade',
    'online-lobby',
  ]
    .map((name) => `<link rel="stylesheet" href="/web/${name}.css">`)
    .join('')
  return `<!doctype html><html lang="${locale}">
    <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
    ${sheets}<canvas id="canvas" width="800" height="600"></canvas>
    <script>
      window.goonkHostedAlerts = { endpoint:'/relay', poolEndpoint:'http://localhost/relay', publicKey:'AA' }
      const declineAutosave = (action, id) => action === 34 && queueMicrotask(() =>
        dispatchEvent(new CustomEvent('goonk-autosave-accepted', {detail:{id, accepted:false}})))
      window.Module = { _vcmiMobileEnable(){}, _vcmiMobileCommand:declineAutosave }
      addEventListener('goonk-mobile-mounted', () => {
        queueMicrotask(() => dispatchEvent(new CustomEvent('goonk-state', {detail:${JSON.stringify(state)}})))
      }, {once:true})
    </script><script type="module">
      import {setLanguage} from '/web/i18n.mjs'
      setLanguage(${JSON.stringify(locale)})
      await import('/web/game-menu.mjs')
      await import('/web/mobile.mjs')
    </script></html>`
}
export async function setup(page, source, locale, state) {
  await silenceTestAudio(page)
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('response', (response) => {
    if (
      response.status() >= 400 &&
      response.request().resourceType() === 'script'
    ) {
      errors.push(response.status() + ' ' + new URL(response.url()).pathname)
    }
  })
  page.on('console', (message) => {
    if (message.text().includes('Translation catalogue unavailable'))
      errors.push(message.text())
  })
  await page.route('**/*', async (route) => {
    const { pathname, searchParams, hostname } = new URL(route.request().url())
    if (hostname !== 'localhost') return route.abort()
    if (pathname === '/fixture') {
      return route.fulfill({
        contentType: 'text/html',
        body: fixture(locale, state),
      })
    }
    if (pathname === '/opfs-worker.js') {
      return route.fulfill({
        contentType: 'text/javascript',
        body: "export const opfsList=async()=>({'Data/game.lod':{length:8192},'Saves/fixture.vsgm1':{length:2048}}),opfsUnlink=async()=>{},opfsFlush=async()=>{};",
      })
    }
    const mime = mimeTypes[extname(pathname)]
    if (!pathname.startsWith('/web/') || !mime)
      return route.fulfill({ status: 404 })
    return route.fulfill({
      contentType: mime,
      path: resolve(source, '.' + pathname),
    })
  })
  await page.goto('http://localhost/fixture?mobile=1')
  return errors
}
