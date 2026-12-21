import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createHillFort } from '../../web/hill-fort.mjs'
import { installMobileEnv } from './mobile-fixtures.mjs'

let environment
let root
let fort
let command

const units = [
  { slot: 1, name: 'Archer', targetName: 'Marksman', count: 6, available: true, cost: [5, 0], rect: { x: 8, y: 12, w: 20, h: 24 } },
  { slot: 3, name: 'Pikeman', targetName: 'Halberdier', count: 12, available: true, cost: [4, 0] },
  { slot: 4, name: 'Scout', count: 3, available: false, limited: true, cost: [] },
  { slot: 5, name: 'Captain', count: 1, available: false, cost: [] },
]
const snapshot = {
  windowToken: 88,
  turn: true,
  resources: [10, 0],
  hillFort: { title: 'Hill Fort', armyId: 3, hash: 912, units },
}
const panel = () => root.querySelector('.hill-fort')
const secondary = () => panel().querySelector('[data-hill-fort-secondary]')
const upgrade = () => panel().querySelector('[data-hill-fort-upgrade]')
const close = () => panel().querySelector('[data-hill-fort-close]')
const checkbox = slot => panel().querySelector(`[data-hill-fort-slot="${slot}"]`)

beforeEach(() => {
  environment = installMobileEnv({ language: 'en' })
  root = document.createElement('main')
  const play = document.createElement('section')
  play.className = 'mobile-play'
  root.append(play)
  document.body.append(root)
  command = vi.fn()
  fort = createHillFort({ root, command })
})

afterEach(async () => {
  fort.update({})
  await Promise.resolve()
  environment.canvas.remove()
  root.remove()
  environment.restore()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

function sendOperation(status, completedSteps, overrides = {}) {
  fort.update({
    ...snapshot,
    hillFortOperation: { hash: 912, armyId: 3, status, completedSteps, ...overrides },
  })
}

function submit() {
  secondary().click()
  upgrade().click()
  expect(upgrade().textContent).toBe('Confirm')
  upgrade().click()
  expect(command).toHaveBeenLastCalledWith(1, 10, 912, 88)
}

it('filters quotes and requests the selected slots until the matching action completes', () => {
  fort.update(snapshot)
  expect(panel().textContent).toContain('Unavailable at this fort')
  expect(panel().textContent).toContain('Fully upgraded')
  expect(upgrade().disabled).toBe(true)
  secondary().click()
  expect(secondary().textContent).toBe('Uncheck all')
  secondary().click()
  expect(secondary().textContent).toBe('Check all')
  secondary().click()
  upgrade().click()
  expect(secondary().textContent).toBe('Cancel')
  secondary().click()
  expect(upgrade().textContent).toBe('Upgrade')
  secondary().click()
  submit()
  expect(close().disabled).toBe(true)
  sendOperation('done', 2, { armyId: 99 })
  sendOperation('done', 2, { hash: 913 })
  sendOperation('running', 0)
  expect(close().disabled).toBe(true)
  sendOperation('done', 2)
  expect(panel().textContent).toContain('Stacks upgraded: 2')
  expect(upgrade().disabled).toBe(true)
  close().click()
  expect(command).toHaveBeenLastCalledWith(2, 0, 0, 88)
  fort.update({})
  expect(panel()).toBeNull()
})

it('rejects unaffordable and stale quotes, preserving explicit free upgrades', () => {
  fort.update({ ...snapshot, resources: [] })
  secondary().click()
  expect(panel().textContent).toContain('Not enough resources')
  expect(upgrade().disabled).toBe(true)
  fort.update(snapshot)
  upgrade().click()
  secondary().click()
  upgrade().click()
  expect(upgrade().textContent).toBe('Confirm')
  upgrade().click()
  sendOperation('changed')
  expect(panel().textContent).toContain('The quote changed')
  submit()
  sendOperation('interrupted')
  expect(panel().textContent).toContain('Upgrade interrupted. Stacks upgraded: 0')

  const free = { ...units[0], cost: [] }
  fort.update({ ...snapshot, hillFort: { ...snapshot.hillFort, hash: 915, units: [free] } })
  expect(panel().textContent).toContain('Free')
  secondary().click()
  expect(upgrade().disabled).toBe(false)
  fort.update({ ...snapshot, turn: false, hillFort: { ...snapshot.hillFort, hash: 917, units: [] } })
  expect(panel().textContent).toContain('No upgrades are available here')
  expect(secondary().disabled).toBe(true)
})

it('uses the native checkbox and paints only units with supplied engine rectangles', async () => {
  expect(fort.paint(environment.canvas)).toBe(false)
  fort.update(snapshot)
  const canvas = panel().querySelector('[data-hill-fort-art="1"]')
  const noRectangle = panel().querySelector('[data-hill-fort-art="3"]')
  expect(fort.paint(environment.canvas)).toBe(true)
  expect(canvas.getContext('2d').drawImage).toHaveBeenCalledWith(
    environment.canvas, 8, 12, 20, 24, 0, 0, 58, 64,
  )
  expect(noRectangle.getContext('2d').drawImage).not.toHaveBeenCalled()
  const check = checkbox(1)
  check.focus()
  check.checked = true
  check.dispatchEvent(new Event('change', { bubbles: true }))
  await Promise.resolve()
  expect(document.activeElement).toBe(checkbox(1))
  expect(upgrade().disabled).toBe(false)
  const selected = checkbox(1)
  selected.checked = false
  selected.dispatchEvent(new Event('change', { bubbles: true }))
  await Promise.resolve()
  expect(upgrade().disabled).toBe(true)
  expect(checkbox(4).disabled).toBe(true)
})

it('ignores events from other controls and queued changes after native teardown', async () => {
  fort.update(snapshot)
  const section = panel().querySelector('.hill-fort__roster')
  section.dispatchEvent(new Event('change', { bubbles: true }))
  section.click()
  checkbox(4).dispatchEvent(new Event('change', { bubbles: true }))
  expect(upgrade().disabled).toBe(true)
  expect(command).not.toHaveBeenCalled()

  const foreign = document.createElement('button')
  panel().append(foreign)
  foreign.click()
  foreign.remove()
  expect(command).not.toHaveBeenCalled()

  const enabled = checkbox(1)
  enabled.checked = true
  enabled.dispatchEvent(new Event('change', { bubbles: true }))
  fort.update({})
  await Promise.resolve()
  expect(panel()).toBeNull()
  expect(command).not.toHaveBeenCalled()
})
