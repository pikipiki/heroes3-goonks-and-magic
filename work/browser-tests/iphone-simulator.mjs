import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'

const driver = process.env.APPIUM_SERVER ?? 'http://127.0.0.1:4723'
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
        platformName: 'iOS',
        browserName: 'Safari',
        'appium:automationName': 'XCUITest',
        'appium:udid': process.env.SIMULATOR_UDID,
        'appium:nativeWebTap': true,
        'appium:nativeWebTapStrict': true,
        'appium:noReset': true,
        'appium:safariInitialUrl': '',
        'appium:newCommandTimeout': 600,
        'appium:wdaLaunchTimeout': 280_000,
        'appium:webviewConnectTimeout': 60_000,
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
console.log('Safari on iOS', capabilities.platformVersion)
const session = (method, address, body) =>
  call(method, `/session/${sessionId}${address}`, body)
const cameraArea = 59
const buttonNamed = (name) =>
  `//button[not(@disabled)][@aria-label="${name}" or starts-with(normalize-space(.), "${name}") or .//*[normalize-space(.)="${name}"]]`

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

const passing =
  /stale element|not interactable|intercepted|debugger did not respond/

async function until(name, probe, limit = patience) {
  const deadline = Date.now() + limit
  while (Date.now() < deadline) {
    const found = await probe().catch((error) => {
      if (!passing.test(error.message)) throw error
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

async function stableGameMenu(orientation) {
  let previous
  return until(`stable Game menu in ${orientation}`, async () => {
    const currentOrientation = await session('GET', '/orientation')
    const target = await shown(buttonNamed('Game menu'))
    if (currentOrientation !== orientation || !target) {
      previous = undefined
      return false
    }

    const bounds = await session('GET', `/element/${target}/rect`)
    const enabled = await session('GET', `/element/${target}/enabled`)
    const signature = JSON.stringify([target, bounds])
    if (!enabled || previous !== signature) {
      previous = enabled ? signature : undefined
      return false
    }

    console.log('Game menu before native tap', orientation, bounds)
    return target
  })
}

async function checkOrientation(orientation) {
  await session('POST', '/orientation', { orientation })
  await button('End turn')
  await picture('map-' + orientation.toLowerCase())
  const target = await stableGameMenu(orientation)
  await session('POST', `/element/${target}/click`, {})
  console.log('native Game menu tap acknowledged', orientation)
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
  await tap('New adventure')
  await button('Start adventure')
  await picture('lobby')
  await tap('Start adventure')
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
  try {
    await picture('failure')
    const orientation = await session('GET', '/orientation')
    const menu = await shown(buttonNamed('Game menu'))
    const settings = await shown(buttonNamed('Settings'))
    const bounds = menu ? await session('GET', `/element/${menu}/rect`) : null
    console.log('Safari failure state', { orientation, menuBounds: bounds, settingsFound: Boolean(settings) })
  } catch (reportError) {
    console.log('Could not finish the Safari failure report:', reportError.message)
  }
  throw error
} finally {
  await session('DELETE', '')
}
