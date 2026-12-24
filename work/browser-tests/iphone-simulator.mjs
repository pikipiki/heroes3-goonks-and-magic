import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'

const driver = process.env.SAFARI_DRIVER ?? 'http://127.0.0.1:4723'
const game =
  process.env.GAME_URL ?? 'https://pikipiki.github.io/heroes3-goonks-and-magic/'
const folder = path.resolve(process.env.IPHONE_REPORT ?? 'iphone-report')
const elementKey = 'element-6066-11e4-a52e-4f735466cecf'
const patience = 300_000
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

const { sessionId, capabilities } = await call('POST', '/session', {
  capabilities: {
    alwaysMatch: {
      browserName: 'safari',
      platformName: 'iOS',
      'safari:useSimulator': true,
      'safari:deviceUDID': process.env.SIMULATOR_UDID,
    },
  },
})
console.log('Safari', capabilities.browserVersion, capabilities.platformName)
const session = (method, address, body) =>
  call(method, `/session/${sessionId}${address}`, body)
const run = (script, ...args) =>
  session('POST', '/execute/sync', { script, args })

const findButton = `
  const [wanted] = arguments
  const nameOf = (button) =>
    (button.getAttribute('aria-label') || button.innerText || '').trim()
  return [...document.querySelectorAll('button')].find((button) => {
    const box = button.getBoundingClientRect()
    const top = document.elementFromPoint(
      box.x + box.width / 2,
      box.y + box.height / 2,
    )
    return (
      new RegExp(wanted, 'i').test(nameOf(button)) &&
      !button.disabled &&
      button.contains(top)
    )
  }) ?? null`

async function until(name, probe) {
  const deadline = Date.now() + patience
  while (Date.now() < deadline) {
    const found = await probe()
    if (found) return found
  }
  throw new Error('Nothing on the screen for ' + name)
}

let shot = 0
async function picture(name) {
  shot += 1
  const file = `${String(shot).padStart(2, '0')}-${name}.png`
  const image = await session('GET', '/screenshot')
  writeFileSync(path.join(folder, file), Buffer.from(image, 'base64'))
}

const button = (name) => until(name, () => run(findButton, name))
async function tap(name, label) {
  const target = await button(name)
  await session('POST', `/element/${target[elementKey]}/click`, {})
  console.log('tapped', label)
}

async function checkOrientation(orientation) {
  await session('POST', '/orientation', { orientation })
  await until(orientation, () =>
    run(
      'return innerWidth > innerHeight === (arguments[0] === "LANDSCAPE")',
      orientation,
    ),
  )
  await button('^End turn')
  await picture('map-' + orientation.toLowerCase())
  await tap('^(Game menu|Menu du jeu)$', 'menu')
  const settings = await button('^Settings$')
  const { left, inset } = await run(
    `const probe = document.createElement('div')
    probe.style.paddingLeft = 'env(safe-area-inset-left)'
    document.body.append(probe)
    const inset = parseFloat(getComputedStyle(probe).paddingLeft)
    probe.remove()
    return { left: arguments[0].getBoundingClientRect().left, inset }`,
    settings,
  )
  await picture('menu-' + orientation.toLowerCase())
  assert(left >= inset, `The menu is under the camera: ${left} < ${inset}`)
  await tap('^Close', 'close the menu')
}

try {
  await session('POST', '/url', { url: game })
  await tap('^New adventure$', 'new adventure')
  await tap('^Start adventure', 'start')
  await button('^End turn')
  await picture('map')
  await tap('^(Towns|Castles)', 'towns')
  await tap('^Build$', 'build')
  await picture('buildings')
  await tap('^Close', 'close the buildings')
  await tap('^Back$', 'back to the map')
  await tap('^End turn', 'end turn')
  await until('the second day', () =>
    run('return /\\b2D 1W 1M/.test(document.body.innerText)'),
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
