import { findBrowserModuleFile } from '../../scripts/browser-module-resolution.mts'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { readFileSync } from 'node:fs'
import { sendFile, startServer, workerFor } from './offline-server-fixture.mjs'
import { forEachBrowser } from './engine-bridge-fixture.mjs'
import { silenceTestAudio } from './silent-audio.mjs'

const slowReplyMs = 4500
const updater = readFileSync(
  findBrowserModuleFile(process.cwd(), 'web/offline-release.mjs'),
  'utf8',
)
const timedWait = readFileSync(
  findBrowserModuleFile(process.cwd(), 'web/timed-wait.mjs'),
  'utf8',
)
const script = `import {refreshOfflineRelease} from './offline-release.mjs';
const [status,ready,control,update]=document.querySelectorAll('p');
const showControl=()=>{control.textContent=navigator.serviceWorker.controller?'Offline copy active':'';};
navigator.serviceWorker.addEventListener('controllerchange',showControl);showControl();
if(!await refreshOfflineRelease(message=>{status.textContent=message;})){
 ready.textContent='Ready '+document.title;
 const registration=await navigator.serviceWorker.getRegistration();
 const showUpdate=()=>{update.textContent=registration?.waiting?'Update waiting':'';};
 registration?.installing?.addEventListener('statechange',showUpdate);showUpdate();
}`
const network = { version: 'first', available: true, release: null }

const server = await startServer(async (request, response) => {
  if (!network.available) {
    request.socket.destroy()
    return
  }
  const { version, release } = network
  const { pathname } = new URL(request.url, 'http://localhost')
  const name = pathname.split('/').slice(2).join('/')
  const files = {
    'game.html': `<!doctype html><head><title>${version}</title><meta name="goonk-release" content="${version}"></head><body><p></p><p></p><p></p><p></p><script type="module" src="./web/start.mjs"></script></body>`,
    'web/start.mjs': script,
    'web/offline-release.mjs': updater,
    'web/timed-wait.mjs': timedWait,
  }
  const body =
    name === 'coi-serviceworker.js'
      ? workerFor(version, files, { 'game.html': version })
      : files[name]
  if (name === 'game.html') await release
  sendFile(response, name, { body })
})
const url = `${server.origin}/heroes/game.html?mobile=1#resume`
const savedGame = { name: 'saved-game-fixture', value: 'keep' }

const ready = (page, version) =>
  page.getByText(`Ready ${version}`, { exact: true }).waitFor()

async function openGame(context, address = url) {
  const page = await context.newPage()
  await silenceTestAudio(page)
  await page.goto(address)
  return page
}

async function checkSaved(context) {
  const { origins } = await context.storageState()
  const stored = origins.find(({ origin }) => origin === server.origin)
  assert.deepEqual(
    stored?.localStorage.find(({ name }) => name === savedGame.name),
    savedGame,
  )
}

async function installSlowRelease(page) {
  const slowReply = AbortSignal.timeout(slowReplyMs)
  network.version = 'slow'
  network.release = once(slowReply, 'abort')
  await page.reload()
  await page.getByText('Téléchargement de la mise à jour…').waitFor()
  assert.equal(slowReply.aborted, false)
  await ready(page, 'slow')
  assert.equal(slowReply.aborted, true)
  network.release = null
}

async function checkReleases(context) {
  Object.assign(network, { version: 'first', available: true, release: null })
  const page = await openGame(context)
  await ready(page, 'first')
  await page.getByText('Offline copy active').waitFor()
  await checkSaved(context)

  const playing = await openGame(context)
  await ready(playing, 'first')
  network.version = 'second'
  await page.reload()
  await ready(page, 'first')
  await page.getByText('Update waiting').waitFor()
  assert.equal(await playing.title(), 'first')

  await playing.close()
  await page.reload()
  await ready(page, 'second')
  assert.equal(page.url(), url)
  await checkSaved(context)

  await installSlowRelease(page)
  assert.equal(page.url(), url)
  await checkSaved(context)

  Object.assign(network, { version: 'third', available: false })
  await page.goto(url.replace('?mobile=1', '?mobile=1&offline=1'))
  await ready(page, 'slow')
  await checkSaved(context)

  network.available = true
  await page.goto(url)
  await ready(page, 'third')
  await checkSaved(context)
}

try {
  await forEachBrowser(async ({ name, browser }) => {
    const origins = [{ origin: server.origin, localStorage: [savedGame] }]
    const context = await browser.newContext({
      storageState: { cookies: [], origins },
    })
    await checkReleases(context)
    console.log(
      'PASS',
      name,
      'update on launch, other game protected, offline launch, network return',
    )
  })
} finally {
  await server.stop()
}
