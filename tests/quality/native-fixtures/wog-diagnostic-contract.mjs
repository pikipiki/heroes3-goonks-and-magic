import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { readFileSync, rmSync } from 'node:fs'
import { createServer } from 'node:http'
import { join } from 'node:path'

const [workspace, fixture, rawDir] = process.argv.slice(2)
const cli = join(workspace, 'work/browser-tests/wog-options-slow-repro.mjs')
const observer = join(workspace, 'tests/quality/native-fixtures/wog-diagnostic-observer.mjs')
const html = `<!doctype html><meta charset="utf-8">
  <button data-action="20">New game</button>
  <section class="wog-options">
    <button data-ui-accordion-summary>WoG options</button>
    <div hidden>
      <label><input type="radio" name="first" data-wog-option="0" value="1" checked>First</label>
      <label><input type="radio" name="second" data-wog-option="1" value="1">Second</label>
    </div>
  </section>
  <script>
    window.goonkSessionRecovery = {phase:'done'}
    window.goonkMobileState = {mode:'menu', wogOptions:[1,0]}
    window.Module = {HEAP8:new Int8Array(1024)}
    document.querySelector('[data-action="20"]').onclick = () => {
      Object.assign(window.goonkMobileState, { mode:'lobby', lobbyReady:true, wogOptionsEditable:true, selectedMap:'Test map' })
      console.log('fixture ready')
      console.warn('fixture memory diagnostic')
    }
    document.querySelector('[data-ui-accordion-summary]').onclick = () => {
      const options = document.querySelector('.wog-options div')
      options.hidden = false
      options.className = 'MuiCollapse-entered'
    }
    document.querySelector('[data-wog-option="1"]').onchange = () => {
      window.goonkMobileState.wogOptions[1] = 1
      throw new Error('test page error for diagnostic retention')
    }
  </script>`

async function observe(origin, engine, expected, mode) {
  const report = mode === 'defaults' ? '/tmp/wog-options-slow-repro.json' : join(fixture, engine + '-' + expected + '.json')
  const env = {
    ...process.env,
    GOONK_TEST_ORIGIN: origin,
    WOG_DELAY_MS: '0',
    WOG_IDLE_MS: '1',
    WOG_ENGINE: engine,
    WOG_REPORT: report,
    NODE_V8_COVERAGE: rawDir,
  }
  if (mode === 'defaults') {
    for (const name of ['GOONK_TEST_ORIGIN','WOG_DELAY_MS','WOG_IDLE_MS','WOG_ENGINE','WOG_REPORT']) delete env[name]
  }
  if (mode === 'event') env.WOG_CONTRACT_BROWSER_EVENT = '1'
  const subprocess = spawn(process.execPath, ['--import', observer, cli], {
    cwd: workspace,
    stdio: ['ignore', 'pipe', 'pipe'],
    env,
    signal: AbortSignal.timeout(mode === 'defaults' ? 120_000 : 45_000),
  })
  let messages = ''
  subprocess.stdout.on('data', (data) => { messages += data })
  subprocess.stderr.on('data', (data) => { messages += data })
  const [status] = await once(subprocess, 'close')
  assert.equal(status, expected, messages)
  return JSON.parse(readFileSync(report, 'utf8'))
}

const server = createServer((request, response) => {
  response.writeHead(200, { 'content-type': 'text/html' })
  response.end(html)
})
server.listen(8783, '127.0.0.1')
await once(server, 'listening')
const origin = `http://127.0.0.1:${server.address().port}`
try {
  for (const browser of ['chromium', 'webkit']) {
    const data = await observe(origin, browser, 0)
    assert.equal(data.loads, 1)
    assert.equal(data.log.filter(({kind}) => kind === 'acknowledged').length, 2)
    assert.ok(data.log.some(({kind}) => kind === 'pageerror'))
    assert.ok(data.log.some(({kind}) => kind === 'console.warning'))
    assert.ok(!data.log.some(({kind}) => kind === 'fatal'))
    assert.deepEqual(data.log.find(({kind}) => kind === 'allSet').data.choices, [1, 1])
    assert.equal(data.log.find(({kind}) => kind === 'idle').data.wasmHeapBytes, 1024)
    console.log(browser + ' acknowledged both choices')
  }
  const defaults = await observe(origin, 'chromium', 0, 'defaults')
  assert.equal(defaults.log.filter(({kind}) => kind === 'idle').length, 4)
  rmSync('/tmp/wog-options-slow-repro.json')
  console.log('Default invocation completed four idle observations')
  const notification = await observe(origin, 'chromium', 0, 'event')
  assert.ok(notification.log.some(({kind}) => kind === 'crash'))
  console.log('Browser event fixture reached the diagnostic listener')

} finally {
  server.close()
  await once(server, 'close')
}
const failure = await observe(origin, 'chromium', 1)
assert.ok(failure.log.some(({kind}) => kind === 'fatal'))
console.log('WoG diagnostic logs both native-style acknowledgements, observation phases and navigation failures.')
