import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { request as requestHttp } from 'node:http'
import { request as requestHttps } from 'node:https'
import path from 'node:path'

const driver = process.env.APPIUM_SERVER ?? 'http://127.0.0.1:4723'
const game =
  process.env.GAME_URL ?? 'https://pikipiki.github.io/heroes3-goonks-and-magic/'
const folder = path.resolve(process.env.IPHONE_REPORT ?? 'iphone-report')
const elementKey = 'element-6066-11e4-a52e-4f735466cecf'
const patience = 300_000
const sessionPatience = 600_000
const downloadPatience = 900_000
const lobbyTapLimit = 3
const lobbyTapInterval = 10_000
const menuOpenPatience = 10_000
const townOpenPatience = 10_000
const menuAttempts = []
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

class SessionRejected extends Error {}

async function startSession(capabilities) {
  const endpoint = new URL(driver + '/session')
  const transport = endpoint.protocol === 'https:' ? requestHttps : requestHttp
  const response = await new Promise((resolve, reject) => {
    const request = transport(
      endpoint,
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        signal: AbortSignal.timeout(sessionPatience),
      },
      resolve,
    )
    request.once('error', reject)
    request.end(JSON.stringify(capabilities))
  })
  let body = ''
  for await (const chunk of response) body += chunk

  const { value } = JSON.parse(body)
  if (response.statusCode < 200 || response.statusCode >= 300)
    throw new SessionRejected(`${value.error}: ${value.message}`)

  return value
}

const openSession = () =>
  startSession({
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
    if (!(error instanceof SessionRejected) || attempts === 1) throw error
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

async function poll(probe, limit) {
  const deadline = Date.now() + limit
  while (Date.now() < deadline) {
    const found = await probe().catch((error) => {
      if (!passing.test(error.message)) throw error
    })
    if (found) return found
  }
  return null
}

async function until(name, probe, limit = patience) {
  const found = await poll(probe, limit)
  if (found) return found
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

const touch = (element) => session('POST', `/element/${element}/click`, {})

async function tap(name) {
  await until(name, async () => {
    const target = await shown(buttonNamed(name))
    if (!target) return false
    await touch(target)
    return true
  })
  console.log('tapped', name)
}

async function openTowns() {
  await tap('Towns')
  const buildButton = await poll(
    () => shown(buttonNamed('Build')),
    townOpenPatience,
  )
  if (buildButton) return

  const target = await until(
    'Build or Towns',
    async () => {
      const openedTown = await shown(buttonNamed('Build'))
      if (openedTown) return { openedTown }
      const townsButton = await shown(buttonNamed('Towns'))
      return townsButton && { townsButton }
    },
    townOpenPatience,
  )
  if (target.openedTown) return

  console.log('Towns is still visible; retrying the native tap once')
  await touch(target.townsButton)
}

async function adventureButtonWhenReady() {
  const loading = await shown('//*[@id="asset-loading"]')
  if (loading) return null

  return shown(buttonNamed('New adventure'))
}

async function openLobby(initialButton) {
  let presses = 0
  let nextTap = 0
  let initialTarget = initialButton

  await until('Start adventure', async () => {
    if (!initialTarget) {
      const start = await shown(buttonNamed('Start adventure'))
      if (start) {
        console.log(
          new Date().toISOString(),
          'Start adventure visible',
          presses,
        )
        return true
      }
      if (presses >= lobbyTapLimit || Date.now() < nextTap) return false
    }

    const target = initialTarget ?? (await adventureButtonWhenReady())
    initialTarget = null
    if (!target) return false

    presses += 1
    const startedAt = Date.now()
    try {
      await touch(target)
      console.log('tapped New adventure, attempt', presses)
    } finally {
      const returnedAt = Date.now()
      nextTap = returnedAt + lobbyTapInterval
      const stamp = new Date(returnedAt).toISOString()
      const fileStamp = stamp.replaceAll(':', '-')
      console.log(
        stamp,
        'iPhone tap ended',
        presses,
        returnedAt - startedAt,
        'ms',
      )

      try {
        await picture(`new-adventure-${presses}-${fileStamp}`)
      } catch (error) {
        console.warn('Could not capture iPhone tap', presses, error.message)
      }
    }

    return false
  })
}

async function pressGameMenu(orientation, attempt, buttonElement) {
  menuAttempts.push({ orientation, attempt })
  writeFileSync(
    path.join(folder, 'game-menu-attempts.json'),
    JSON.stringify(menuAttempts),
  )
  console.log(orientation, 'Game menu press', attempt)
  await touch(buttonElement)
}

async function openGameMenu(orientation) {
  await pressGameMenu(orientation, 1, await button('Game menu'))
  const settings = await poll(
    () => shown(buttonNamed('Settings')),
    menuOpenPatience,
  )
  if (settings) return settings

  const target = await until(
    'Settings or Game menu',
    async () => {
      const opened = await shown(buttonNamed('Settings'))
      if (opened) return { opened }
      const menuButton = await shown(buttonNamed('Game menu'))
      return menuButton && { menuButton }
    },
    menuOpenPatience,
  )
  if (target.opened) return target.opened

  await pressGameMenu(orientation, 2, target.menuButton)
  return button('Settings', menuOpenPatience)
}

async function checkOrientation(orientation) {
  await session('POST', '/orientation', { orientation })
  await button('End turn')
  await picture('map-' + orientation.toLowerCase())
  const settings = await openGameMenu(orientation)
  const { x: left } = await session('GET', `/element/${settings}/rect`)
  await picture('menu-' + orientation.toLowerCase())
  if (orientation === 'LANDSCAPE')
    assert(left >= cameraArea, `The menu is under the camera: ${left}`)
  await tap('Close')
}

try {
  await session('POST', '/url', { url: game })
  const opened = Date.now()
  const adventure = await until(
    'New adventure',
    adventureButtonWhenReady,
    downloadPatience,
  )
  console.log('ready after', Math.round((Date.now() - opened) / 1000), 's')
  await openLobby(adventure)
  await picture('lobby')
  await tap('Start adventure')
  await button('End turn')
  await picture('map')
  await openTowns()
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
