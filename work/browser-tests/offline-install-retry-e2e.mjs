import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { sendFile, startServer, workerFor } from './offline-server-fixture.mjs'
import { forEachBrowser } from './engine-bridge-fixture.mjs'
import { silenceTestAudio } from './silent-audio.mjs'

const output = process.env.REVIEW_OUTPUT || '/tmp/goonk-offline-install-retry'
const verified = 'export const release = "verified";'
const html = `<!doctype html><meta charset="utf-8"><title>Offline installation control</title>
<p role="status"></p><button>Read the cached module</button><button>Count the caches</button><output></output><script type="module">
const status=document.querySelector('[role=status]'),answer=document.querySelector('output'),[read,count]=document.querySelectorAll('button');
read.onclick=async()=>{answer.textContent=await fetch('./web/cache-only.mjs').then(reply=>reply.text());};
count.onclick=async()=>{const prefix='heroes-goonk-shell:'+new URL('./',location.href).pathname+':';answer.textContent='Caches: '+(await caches.keys()).filter(name=>name.startsWith(prefix)).length;};
const registration=await navigator.serviceWorker.register('./coi-serviceworker.js',{scope:'./',updateViaCache:'none'});
const worker=registration.installing||registration.waiting||registration.active;
const show=()=>{status.textContent=[worker.state,registration.active?'active':'inactive',registration.waiting?'waiting':'idle',navigator.serviceWorker.controller?'controlled':'free'].join(' ');};
worker.addEventListener('statechange',show);navigator.serviceWorker.addEventListener('controllerchange',show);show();
</script>`
const cases = new Map()
const results = []

function cachedModule(fixture) {
  fixture.attempts += 1
  const failing =
    fixture.kind === 'permanent' ||
    (fixture.kind === 'transient' && fixture.attempts === 1)
  if (failing) return { status: 503, body: 'Temporary CDN failure' }
  if (fixture.kind === 'corrupt')
    return { body: 'export const release = "wrong bytes";' }
  return { body: verified }
}

const server = await startServer((request, response) => {
  const { pathname } = new URL(request.url, 'http://localhost')
  const [, key, ...parts] = pathname.split('/')
  const name = parts.join('/')
  const fixture = cases.get(key)
  if (fixture?.blocked) {
    request.socket.destroy()
    return
  }
  const files = { 'game.html': html, 'web/cache-only.mjs': verified }
  if (!fixture) sendFile(response, name)
  else if (name === 'web/cache-only.mjs')
    sendFile(response, name, cachedModule(fixture))
  else if (name === 'coi-serviceworker.js')
    sendFile(response, name, { body: workerFor(key, files) })
  else sendFile(response, name, { body: files[name] })
})

async function checkInstalled({ page, fixture }) {
  await page.getByText('activated active idle controlled').waitFor()
  assert.equal(fixture.attempts, 2)
  fixture.blocked = true
  await page.getByRole('button', { name: 'Read the cached module' }).click()
  await page.getByText(verified, { exact: true }).waitFor()
  return { offlineVerifiedBytes: true }
}

async function checkRefused({ page, fixture }) {
  await page.getByText('redundant inactive idle free').waitFor()
  assert.equal(fixture.attempts, 3)
  await page.getByRole('button', { name: 'Count the caches' }).click()
  await page.getByText('Caches: 0', { exact: true }).waitFor()
  return { incompleteCacheRemoved: true, unverifiedReleaseNotActivated: true }
}

async function checkCase(browser, name, kind) {
  const key = `${name}-${kind}`
  const fixture = { kind, attempts: 0, blocked: false }
  cases.set(key, fixture)
  const page = await browser.newPage()
  await silenceTestAudio(page)
  await page.goto(`${server.origin}/${key}/game.html`)
  const scene = { page, fixture }
  const check = kind === 'transient' ? checkInstalled : checkRefused
  const proof = await check(scene)
  const { attempts } = fixture
  results.push({ browser: name, case: kind, passed: true, attempts, ...proof })
  await page.close()
}

try {
  await forEachBrowser(async ({ name, browser }) => {
    for (const kind of ['transient', 'permanent', 'corrupt'])
      await checkCase(browser, name, kind)
  })
  await mkdir(output, { recursive: true })
  const scope =
    'Real browser service workers; one 503 is retried, permanent 503 and integrity mismatch stop after 3 attempts, incomplete caches are removed, verified cached bytes work offline.'
  await writeFile(
    `${output}/result.json`,
    `${JSON.stringify({ passed: true, scope, cases: results }, null, 2)}\n`,
  )
  console.log(
    'PASS offline installation retries, integrity and bounded failures',
  )
} finally {
  await server.stop()
}
