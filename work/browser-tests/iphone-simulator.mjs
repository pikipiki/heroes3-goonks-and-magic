import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'

const driver = process.env.SAFARI_DRIVER ?? 'http://127.0.0.1:4723'
const game =
  process.env.GAME_URL ?? 'https://pikipiki.github.io/heroes3-goonks-and-magic/'
const folder = path.resolve(process.env.IPHONE_REPORT ?? 'iphone-report')
const elementKey = 'element-6066-11e4-a52e-4f735466cecf'
const patience = 300_000
const downloadPatience = 900_000
mkdirSync(folder, { recursive: true })

async function call(method, address, body) {
  const response = await fetch(driver + address, {
    method,
    headers: { 'content-type': 'application/json' },
    body: body && JSON.stringify(body),
  })
  const { value } = await response.json()
  if (!response.ok) throw new Error(`${value.error}: ${value.message}`)
  return value
}

const openSession = () =>
  call('POST', '/session', {
    capabilities: {
      alwaysMatch: {
        browserName: 'safari',
        platformName: 'iOS',
        'safari:useSimulator': true,
        'safari:deviceUDID': process.env.SIMULATOR_UDID,
      },
    },
  })

async function connect(attempts) {
  try {
    return await openSession()
  } catch (error) {
    if (attempts === 1) throw error
    console.log('Safari was not ready:', error.message)
    return connect(attempts - 1)
  }
}

const { sessionId, capabilities } = await connect(4)
console.log('Safari', capabilities.browserVersion, capabilities.platformName)
const session = (method, address, body) =>
  call(method, `/session/${sessionId}${address}`, body)
const cameraArea = 59
const buttonNamed = (name) =>
  `//button[not(@disabled)][@aria-label="${name}" or starts-with(normalize-space(.), "${name}")]`

let lastSeen = 'nothing looked up'
async function shown(using) {
  const found = await session('POST', '/elements', {
    using: 'xpath',
    value: using,
  })
  for (const { [elementKey]: element } of found) {
    const { width, height } = await session('GET', `/element/${element}/rect`)
    if (width && height) return element
    lastSeen = `${found.length} found, first hidden one ${width}×${height}`
  }
  if (!found.length) lastSeen = 'no such element'
  return null
}

async function until(name, probe, limit = patience) {
  const deadline = Date.now() + limit
  while (Date.now() < deadline) {
    const found = await probe().catch((error) => {
      if (!/stale element|not interactable|intercepted/.test(error.message))
        throw error
    })
    if (found) return found
  }
  throw new Error(`Nothing on the screen for ${name}: ${lastSeen}`)
}

let shot = 0
async function picture(name) {
  shot += 1
  const file = `${String(shot).padStart(2, '0')}-${name}.png`
  const image = await session('GET', '/screenshot')
  writeFileSync(path.join(folder, file), Buffer.from(image, 'base64'))
}

const button = (name, limit) =>
  until(name, () => shown(buttonNamed(name)), limit)
async function tap(name) {
  await until(name, async () => {
    const target = await shown(buttonNamed(name))
    if (!target) return false
    await session('POST', `/element/${target}/click`, {})
    return true
  })
  console.log('tapped', name)
}

const watching = `
window.pressLog = [];
const began = performance.now();
const kinds = ['touchstart','touchend','touchcancel','pointerdown','pointerup','pointercancel','mouseover','mousemove','mousedown','mouseup','click'];
for (const kind of kinds) window.addEventListener(kind, (event) => {
  const button = event.target.closest?.('button');
  window.pressLog.push([Math.round(performance.now() - began), kind, event.target.tagName, button?.textContent.trim().slice(0, 20), event.isTrusted]);
}, true);
new MutationObserver((records) => {
  const names = records.slice(0, 4).map(({ type, target, attributeName, addedNodes }) => [type, target.nodeName + '.' + (target.className || ''), attributeName, addedNodes.length].join(' '));
  window.pressLog.push([Math.round(performance.now() - began), 'changed', records.length, names.join(' | ').slice(0, 240)]);
}).observe(document.body, { subtree: true, childList: true, attributes: true });
return true`
const execute = (script) =>
  session('POST', '/execute/sync', { script, args: [] })

async function readPress(name) {
  const lines = await execute(
    'const log = window.pressLog; window.pressLog = []; return log',
  )
  const first = lines.findIndex(([, kind]) => /touch|pointer|mouse/.test(kind))
  console.log(`press ${name}: ${lines.length} records, first event ${first}`)
  for (const line of lines.slice(Math.max(0, first - 6), first + 60))
    console.log('  ', JSON.stringify(line))
}

async function openLobby() {
  for (let presses = 1; presses <= 3; presses++) {
    await tap('New adventure')
    const opened = await button('Start adventure', 90_000).catch(() => null)
    await readPress('New adventure ' + presses)
    await picture(`lobby-${presses}`)
    if (opened) {
      console.log('lobby opened after presses:', presses)
      return
    }
  }
  throw new Error('New adventure never opened the lobby')
}

async function checkOrientation(orientation) {
  await session('POST', '/orientation', { orientation })
  await button('End turn')
  await picture('map-' + orientation.toLowerCase())
  await tap('Game menu')
  const settings = await button('Settings')
  const { x: left } = await session('GET', `/element/${settings}/rect`)
  await picture('menu-' + orientation.toLowerCase())
  if (orientation === 'LANDSCAPE')
    assert(left >= cameraArea, `The menu is under the camera: ${left}`)
  await tap('Close')
}

try {
  await session('POST', '/url', { url: game })
  const opened = Date.now()
  await button('New adventure', downloadPatience)
  console.log('ready after', Math.round((Date.now() - opened) / 1000), 's')
  await execute(watching)
  await openLobby()
  for (let presses = 1; presses <= 3; presses++) {
    await tap('Start adventure')
    const started = await button('End turn', 120_000).catch(() => null)
    await readPress('Start adventure ' + presses)
    if (started) break
  }
  await button('End turn')
  await picture('map')
  await tap('Towns')
  await tap('Build')
  await picture('buildings')
  await tap('Close')
  await tap('Back')
  await tap('End turn')
  await until('the second day', () =>
    shown('//button[contains(normalize-space(.), "6d")]'),
  )
  await picture('second-day')
  await checkOrientation('PORTRAIT')
  await checkOrientation('LANDSCAPE')
  console.log('PASS iPhone simulator')
} catch (error) {
  await picture('failure')
  throw error
} finally {
  await session('DELETE', '')
}
