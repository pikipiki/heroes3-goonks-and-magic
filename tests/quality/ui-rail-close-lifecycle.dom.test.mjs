import { userEvent, within } from 'storybook/test'
import { afterEach, expect, it, vi } from 'vitest'
import { useRailChrome } from '../../web/ui/rail-chrome.mjs'

const label = /^(Close|Fermer)$/
const setViewport = (app, width, height) => {
  Object.defineProperties(app, {
    clientWidth: { configurable: true, value: width },
    clientHeight: { configurable: true, value: height },
  })
}

function mountRail(withDialog = true) {
  const app = document.createElement('main')
  app.dataset.mode = 'town'
  const head = `<header class="ui-rail-header" aria-label="Fixture rail header">
    <button class="ui-header-close-control" tabindex="0">Native action</button>
    </header>`
  app.innerHTML = `<nav class="mobile-top" aria-label="Kingdom"></nav>${
    withDialog ? `<div class="MuiDialog-paper">${head}</div>` : head
  }`
  document.body.append(app)
  const controls = within(app)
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
