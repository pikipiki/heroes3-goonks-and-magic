import { userEvent, within } from 'storybook/test'
import { afterEach, expect, it, vi } from 'vitest'
import { useRailChrome } from '../../web/ui/rail-chrome.mjs'

const label = /^(Close|Fermer)$/

interface RectElement {
  getBoundingClientRect: () => { height: number }
}

interface MountControls {
  getByRole(role: string, options: { name: string }): RectElement
  getByLabelText(text: string): RectElement
}

const setViewport = (app: HTMLElement, width: number, height: number): void => {
  Object.defineProperties(app, {
    clientWidth: { configurable: true, value: width },
    clientHeight: { configurable: true, value: height },
  })
}

function mountRail(withDialog = true): HTMLElement {
  const app = document.createElement('main')

  app.dataset.mode = 'town'

  const head = `<header class="ui-rail-header" aria-label="Fixture rail header">
    <button class="ui-header-close-control" tabindex="0">Native action</button>
    </header>`

  app.innerHTML = `<nav class="mobile-top" aria-label="Kingdom"></nav>${
    withDialog
      ? `<div class="MuiDialog-paper" role="dialog" aria-label="Hall">${head}</div>`
      : head
  }`
  document.body.append(app)

  const controls: MountControls = within(app)

  controls.getByRole('navigation', { name: 'Kingdom' }).getBoundingClientRect =
    () => ({ height: 45 })
  controls.getByLabelText('Fixture rail header').getBoundingClientRect =
    () => ({ height: 80 })

  return app
}

afterEach(() => {
  document.body.replaceChildren()
})

it('remounts the rail close only when usable and forwards one command', async () => {
  const user = userEvent.setup()
  const app = mountRail()
  const controls = within(app)
  const native = controls.getByRole('button', { name: 'Native action' })
  const command = vi.fn()

  native.addEventListener('click', command)
  setViewport(app, 390, 844)
  useRailChrome(app)

  expect(
    controls.queryByRole('button', { name: label, hidden: true }),
  ).toBeNull()

  let prior

  for (let cycle = 0; cycle < 3; cycle++) {
    setViewport(app, 844, 390)
    useRailChrome(app)

    const close = controls.getByRole('button', { name: label })

    expect(close).not.toBe(prior)
    expect(native.getAttribute('tabindex')).toBe('-1')

    prior = close
    await user.click(close)

    expect(command).toHaveBeenCalledTimes(cycle + 1)

    setViewport(app, 390, 844)
    useRailChrome(app)

    expect(
      controls.queryByRole('button', { name: label, hidden: true }),
    ).toBeNull()
    expect(native.getAttribute('tabindex')).toBe('0')

    await user.click(close)

    expect(command).toHaveBeenCalledTimes(cycle + 1)
  }
})

it('retains the single rail close in the ordinary kingdom bar', async () => {
  const app = mountRail(false)
  const controls = within(app)
  const bar = controls.getByRole('navigation', { name: 'Kingdom' })
  const native = controls.getByRole('button', { name: 'Native action' })
  const command = vi.fn()

  native.addEventListener('click', command)
  setViewport(app, 844, 390)
  useRailChrome(app)

  const close = within(bar).getByRole('button', { name: label })

  useRailChrome(app)

  expect(within(bar).getByRole('button', { name: label })).toBe(close)

  const user = userEvent.setup()

  await user.click(close)

  expect(command).toHaveBeenCalledOnce()

  setViewport(app, 390, 844)
  useRailChrome(app)

  expect(
    within(bar).queryByRole('button', { name: label, hidden: true }),
  ).toBeNull()
})

it('mounts the recruitment calendar only while the rail has no exit', () => {
  const app = mountRail()
  const controls = within(app)
  const dialog = within(controls.getByRole('dialog', { name: 'Hall' }))
  const kingdom = controls.getByRole('navigation', { name: 'Kingdom' })
  const header = controls.getByLabelText('Fixture rail header')
  const exit = controls.getByRole('button', { name: 'Native action' })
  const native = document.createElement('div')

  native.className = 'mobile-calendar'
  native.dataset.recruitDays = '2'
  kingdom.append(native)

  const cue = () => dialog.queryByText(/^(Recruits|Recrues)$/)

  setViewport(app, 844, 390)
  useRailChrome(app)

  expect(cue()).toBeNull()

  exit.remove()
  useRailChrome(app)

  const mounted = cue()

  if (mounted === null) {
    throw new Error('Missing mounted cue')
  }

  expect(dialog.getByText(/^2\s?(d|j)$/)).not.toBeNull()

  useRailChrome(app)

  expect(cue()).toBe(mounted)

  native.dataset.recruitDays = '3'
  useRailChrome(app)

  expect(dialog.getByText(/^3\s?(d|j)$/)).not.toBeNull()

  header.append(exit)
  useRailChrome(app)

  expect(cue()).toBeNull()
  expect(mounted.isConnected).toBe(false)

  exit.remove()
  useRailChrome(app)

  const remounted = cue()

  if (remounted === null) {
    throw new Error('Missing remounted cue')
  }

  expect(remounted).not.toBe(mounted)

  kingdom.remove()
  useRailChrome(app)

  expect(cue()).toBeNull()
  expect(remounted.isConnected).toBe(false)
})

it('waits for a visible kingdom bar and a page with a rail header', () => {
  const app = mountRail(false)
  const controls = within(app)
  const kingdom: RectElement = controls.getByRole('navigation', {
    name: 'Kingdom',
  })

  const railClose = () =>
    controls.queryByRole('button', { name: label, hidden: true })

  setViewport(app, 844, 390)
  kingdom.getBoundingClientRect = () => ({ height: 0 })
  useRailChrome(app)

  expect(railClose()).toBeNull()

  kingdom.getBoundingClientRect = () => ({ height: 45 })
  useRailChrome(app)

  expect(railClose()).not.toBeNull()

  controls.getByLabelText('Fixture rail header').remove()
  useRailChrome(app)

  expect(railClose()).toBeNull()
  expect(app.dataset.uiRailChrome).toBe('false')
})
