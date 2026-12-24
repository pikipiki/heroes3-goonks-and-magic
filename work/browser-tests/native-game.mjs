import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { EventEmitter, once } from 'node:events'
import { fileURLToPath } from 'node:url'
import { chromium, webkit } from 'playwright-core'
import { keepLastActions } from './native-action-journal.mjs'
import { silenceTestAudio } from './silent-audio.mjs'

const repository = fileURLToPath(new URL('../..', import.meta.url))
const origin = process.env.GOONK_TEST_ORIGIN || 'http://127.0.0.1:8777'
const linkAddress = 'ws://native-game.test/link'
const mapFile = '/home/web_user/.local/share/vcmi/Maps/000-Browser-Journey.vmap'
const longestWait = 120_000
const backgroundSave = 34
const journalLength = 15
export const mapName = '000 - Browser Journey'

const linkScript = `
sessionStorage.setItem('heroes-goonk.storage-failed', 'true')
const link = new WebSocket('${linkAddress}')
const opened = new Promise((resolve) => link.addEventListener('open', resolve))
const report = async (message) => {
  await opened
  link.send(JSON.stringify(message))
}
let native
const observeCalls = () => {
  if (native || !window.Module?._vcmiMobileCommand) return
  native = Module._vcmiMobileCommand
  Module._vcmiMobileCommand = (...values) => {
    report({ call: values })
    return native(...values)
  }
}
let last = ''
addEventListener('goonk-state', ({ detail }) => {
  observeCalls()
  const state = JSON.stringify(detail)
  if (state === last) return
  last = state
  report({ state: detail })
}, { capture: true })
const painted = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
link.addEventListener('message', async ({ data }) => {
  const { number, file, command, pointer } = JSON.parse(data)
  if (file) Module.FS.writeFile('${mapFile}', Uint8Array.from(atob(file), (letter) => letter.charCodeAt(0)))
  if (command) native(...command)
  if (pointer) Module._vcmiMobilePointer(...pointer)
  await painted()
  report({ number })
})
`

const mapScript = `
import io, json, sys, zipfile
changes = json.load(sys.stdin)
out = io.BytesIO()
with zipfile.ZipFile('maps/000-Goonk.vmap') as source, zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as target:
    for name in source.namelist():
        data = source.read(name)
        if name == 'objects.json':
            objects = [item for item in json.loads(data) if item.get('instanceName') != 'trainingOgre']
            for item in objects:
                change = changes.get(item.get('instanceName'), {})
                item['options'].update(change.pop('options', {}))
                item['template'].update(change.pop('template', {}))
                item.update(change)
            data = json.dumps(objects).encode()
        if name == 'header.json':
            data = json.dumps({**json.loads(data), 'name': '${mapName}'}).encode()
        target.writestr(name, data)
sys.stdout.buffer.write(out.getvalue())
`

function buildMap(changes) {
  return execFileSync('python3', ['-c', mapScript], {
    cwd: repository,
    input: JSON.stringify(changes),
    maxBuffer: 1 << 26,
  }).toString('base64')
}

function connect(page) {
  const arrivals = new EventEmitter()
  arrivals.setMaxListeners(0)
  const record = { state: {}, calls: [], journal: [], done: 0, turns: 0 }
  let link
  const ready = page.routeWebSocket(linkAddress, (socket) => {
    link = socket
    socket.onMessage((data) => {
      const { state, call, number } = JSON.parse(data)
      if (state) {
        if (state.canAct && !record.state.canAct) record.turns += 1
        record.state = state
      }
      if (call && call[0] !== backgroundSave) record.calls.push(call)
      if (number) record.done = number
      arrivals.emit('message')
    })
  })
  const until = async (reached, missing) => {
    const signal = AbortSignal.timeout(longestWait)
    while (!reached())
      await once(arrivals, 'message', { signal }).catch(() => {
        throw new Error(missing())
      })
  }
  return { record, ready, until, post: (data) => link.send(data) }
}

const summary = ({ mode, dialogKind, round, activeStack, canAct }) =>
  JSON.stringify({ mode, dialogKind, round, activeStack, canAct })

function gameControls({ record, until, post }) {
  let sent = 0
  let checked = 0
  const deliver = async (message) => {
    const number = ++sent
    post(JSON.stringify({ ...message, number }))
    await until(
      () => record.done >= number,
      () => `The page never answered message ${number}`,
    )
  }
  const reach = async (label, accepted) => {
    await until(
      () => accepted(record.state),
      () =>
        `${label} never came: ${summary(record.state)}\n${record.journal.slice(-journalLength).join('\n')}`,
    )
    return record.state
  }
  return {
    state: () => record.state,
    turns: () => record.turns,
    reach,
    settle: () => deliver({}),
    prepare: (message) => deliver(message),
    command: (...values) =>
      deliver({ command: [...values, 0, 0, 0, 0, 0].slice(0, 6) }),
    async expectCall(expected, action) {
      checked = record.calls.length
      const wanted = [...expected, 0, 0, 0, 0, 0].slice(0, 6)
      await action()
      await until(
        () => record.calls.length > checked,
        () => `Call never sent: ${JSON.stringify(wanted)}`,
      )
      await deliver({})
      const calls = record.calls
        .slice(checked)
        .map((call) => [...call, 0, 0, 0, 0, 0].slice(0, 6))
      assert.deepEqual(calls, [wanted], 'One native call')
    },
  }
}

export async function openNativeGame(
  kind,
  { viewport, changes, site = origin, prepare = async () => {} },
) {
  const browser = await { chromium, webkit }[kind].launch({ headless: true })
  const context = await browser.newContext({
    viewport,
    hasTouch: true,
    bypassCSP: true,
    serviceWorkers: 'block',
  })
  const page = await context.newPage()
  page.setDefaultTimeout(longestWait)
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    link.record.journal.push(message.text().slice(0, 300))
    if (/Server encountered a problem|Assertion failed/u.test(message.text()))
      errors.push(message.text())
  })
  await silenceTestAudio(page)
  const link = connect(page)
  await link.ready
  await page.addInitScript(linkScript)
  await keepLastActions(page)
  await prepare(page)
  const game = gameControls(link)
  const file = buildMap(changes)
  const addMap = async () => {
    await page.getByRole('button', { name: 'New adventure' }).waitFor()
    await game.prepare({ file })
  }
  await page.goto(`${site}/game.html?mobile=1`)
  await addMap()
  return {
    ...game,
    kind,
    page,
    reload: async () => {
      link.record.state = {}
      await page.reload()
      await addMap()
    },
    close: () => browser.close(),
    finish: () => assert.deepEqual(errors, [], 'No error in the game'),
  }
}
