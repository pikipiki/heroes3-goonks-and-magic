import { required } from '../../src/browser/required-value.mts'
import { screen, userEvent } from 'storybook/test'
import { setElementSize } from './mobile-fixtures.mts'
import { it, expect, vi, afterEach } from 'vitest'
import { useRailChrome } from '../../web/ui/rail-chrome.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'

import type { MeasuredHeader } from './ui-kingdom-chrome.dom.test.types.mts'

afterEach(() => {
  vi.restoreAllMocks()
  installScreenComponents().dispose()
  document.body.innerHTML = ''
})

const menuButton = () =>
  screen.queryByRole<HTMLButtonElement>('button', { name: 'Menu' })

const closeButton = () =>
  screen.queryByRole<HTMLButtonElement>('button', { name: 'Close' })

it('renders modal rail chrome in landscape, tracks sources, observers and portrait teardown', async () => {
  useRailChrome(document.createElement('div'))

  const app = document.createElement('div')

  app.id = 'mobile-app'
  app.dataset.mode = 'town'
  setElementSize(app, 844, 390)

  const chrome: MeasuredHeader & Pick<HTMLElement, 'children' | 'innerHTML'> =
    document.createElement('div')

  chrome.className = 'mobile-top'
  chrome.innerHTML =
    '<button id="game-menu-toggle">Adventure menu</button><div class="mobile-resources"></div><div class="mobile-calendar" data-recruit-days="2"></div>'

  const [gameMenu, resources] = chrome.children

  app.append(chrome)
  document.body.append(app)
  chrome.getBoundingClientRect = () => ({ height: 40 })

  const menuClicks: Array<string> = []

  required(gameMenu, 'game menu').addEventListener('click', () => {
    menuClicks.push('menu')
  })

  const paper = document.createElement('div')

  paper.className = 'MuiDialog-paper'

  const railHead: MeasuredHeader = document.createElement('header')

  railHead.className = 'ui-rail-header'
  railHead.getBoundingClientRect = () => ({ height: 40 })

  const railClose = document.createElement('button')

  railClose.className = 'ui-header-close-control'
  railClose.setAttribute('tabindex', '0')

  const closeClicks: Array<string> = []

  railClose.addEventListener('click', () => closeClicks.push('close'))
  railHead.append(railClose)
  paper.append(railHead)
  app.append(paper)

  useRailChrome(app)
  useRailChrome(app)

  const currentMenu = required(menuButton(), 'menu')
  const currentBar = required(currentMenu.parentElement, 'bar')

  paper.append(currentBar.cloneNode(true))
  useRailChrome(app)

  expect(screen.getAllByRole('button', { name: 'Menu' })).toEqual([currentMenu])
  expect([...paper.children]).toEqual([railHead, currentBar])

  await userEvent.click(currentMenu)

  expect(menuClicks).toEqual(['menu'])

  await userEvent.click(required(closeButton(), 'close button'))

  expect(closeClicks).toEqual(['close'])

  const misplacedClose = required(closeButton(), 'misplaced close')

  chrome.append(misplacedClose)
  useRailChrome(app)

  expect(closeButton()).toBe(misplacedClose)
  expect(currentBar.contains(misplacedClose)).toBe(true)

  required(resources, 'resources').setAttribute('aria-label', 'gold')
  await Promise.resolve()

  railClose.disabled = true
  useRailChrome(app)

  const railCloseBtn = required(closeButton(), 'rail close')

  expect(railCloseBtn.disabled).toBe(true)

  railCloseBtn.disabled = false
  await userEvent.click(railCloseBtn)

  expect(closeClicks).toEqual(['close'])

  const secondClose = document.createElement('button')

  secondClose.className = 'ui-header-close-control'
  railClose.remove()
  railHead.append(secondClose)
  useRailChrome(app)

  const formerMenu = required(menuButton(), 'former menu')

  setElementSize(app, 390, 844)
  useRailChrome(app)

  expect(menuButton()).toBeNull()
  expect(formerMenu.isConnected).toBe(false)

  await userEvent.click(formerMenu)

  expect(menuClicks).toEqual(['menu'])

  setElementSize(app, 844, 390)
  secondClose.remove()
  useRailChrome(app)

  expect(paper.contains(menuButton())).toBe(true)

  required(required(menuButton(), 'menu').parentElement, 'bar').remove()
  required(resources, 'resources').remove()
  useRailChrome(app)

  expect(paper.contains(menuButton())).toBe(true)
})

it('follows the resource strip again after it leaves the page and returns', async () => {
  const app = document.createElement('div')

  app.id = 'mobile-app'
  app.dataset.mode = 'town'
  setElementSize(app, 844, 390)

  const top = document.createElement('div')

  top.className = 'mobile-top'

  const strip = document.createElement('div')

  strip.className = 'mobile-resources'
  top.append(strip)

  const paper = document.createElement('div')

  paper.className = 'MuiDialog-paper'
  paper.innerHTML =
    '<header class="ui-rail-header"><button class="ui-header-close-control">✕</button></header>'
  app.append(top, paper)
  document.body.append(app)
  setElementSize(top, 844, 40)
  setElementSize(required(paper.firstElementChild, 'rail header'), 844, 40)
  useRailChrome(app)
  strip.remove()
  useRailChrome(app)
  top.append(strip)
  useRailChrome(app)
  strip.innerHTML =
    '<span data-resource="gold" aria-label="Or : 500"><b class="resource-quantity">500</b></span>'
  await Promise.resolve()

  expect(screen.getAllByText('500')).toHaveLength(2)
})
