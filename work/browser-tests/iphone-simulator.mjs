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
const execute = (script) =>
  session('POST', '/execute/sync', { script, args: [] })
const watchPresses = `
window.presses = [];
const near = (value) => Math.round(value * 10) / 10;
const place = () => {
  const view = window.visualViewport;
  const button = [...document.querySelectorAll('button')].find((node) => /New adventure|Start adventure/.test(node.textContent) && node.getClientRects().length);
  const box = button?.getBoundingClientRect();
  return [innerWidth, innerHeight, view.width, view.height, view.offsetTop, view.scale, box?.left, box?.top, box?.width, box?.height].map(near).join(',');
};
for (const kind of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'touchend', 'click'])
  window.addEventListener(kind, (event) => window.presses.push([kind, near(performance.now()), near(event.clientX), near(event.clientY), event.isPrimary, event.button, event.detail, event.target.tagName, event.target.textContent.slice(0, 20).trim(), place()].join(' ')), true);
return true`
const readPresses = () =>
  execute('return window.presses ? window.presses.splice(0) : []')

async function press(element) {
  const action = (type, more) => ({ type, ...more })
  const origin = { [elementKey]: element }
  await session('POST', '/actions', {
    actions: [
      {
        type: 'pointer',
        id: 'finger',
        parameters: { pointerType: 'touch' },
        actions: [
          action('pointerMove', { duration: 0, x: 0, y: 0, origin }),
          action('pointerDown', { button: 0 }),
          action('pause', { duration: 80 }),
          action('pointerUp', { button: 0 }),
        ],
      },
    ],
  })
  await session('DELETE', '/actions')
}

async function clickThenLift(element) {
  await session('POST', `/element/${element}/click`, {})
  await session('DELETE', '/actions')
}

async function tap(name, touch = press) {
  await until(name, async () => {
    const target = await shown(buttonNamed(name))
    if (!target) return false
    await touch(target)
    return true
  })
  console.log('tapped', name)
}

async function tapFor(name, next) {
  for (let presses = 1; presses <= 4; presses++) {
    await tap(name, presses % 2 ? press : clickThenLift)
    const opened = await button(next, 60_000).catch(() => null)
    console.log(
      name,
      presses,
      opened ? 'opened' : 'nothing',
      (await readPresses()).join('\n  '),
    )
    if (opened) return
    if (!(await shown(buttonNamed(name)))) break
  }
  await button(next)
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
  await execute(watchPresses)
  await tapFor('New adventure', 'Start adventure')
  await picture('lobby')
  await tapFor('Start adventure', 'End turn')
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
