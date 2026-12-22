import { it, expect, vi, afterEach } from 'vitest'
import { useRailChrome } from '../../web/ui/rail-chrome.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'

afterEach(() => {
  vi.restoreAllMocks()
  installScreenComponents().dispose()
  document.body.innerHTML = ''
})

it('renders modal rail chrome in landscape, tracks sources, observers and portrait teardown', async () => {
  useRailChrome(document.createElement('div'))

  const app = document.createElement('div')
  app.id = 'mobile-app'
  app.dataset.mode = 'town'
  Object.defineProperty(app, 'clientWidth', { configurable: true, value: 844 })
  Object.defineProperty(app, 'clientHeight', { configurable: true, value: 390 })
  const chrome = document.createElement('div')
  chrome.className = 'mobile-top'
  chrome.innerHTML =
    '<button id="game-menu-toggle"></button><div class="mobile-resources"></div><div class="mobile-calendar" data-recruit-days="2"></div>'
  app.append(chrome)
  document.body.append(app)
  chrome.getBoundingClientRect = () => ({ height: 40 })

  const menuClicks = []
  app.querySelector('#game-menu-toggle').addEventListener('click', () => {
    menuClicks.push('menu')
  })
  const paper = document.createElement('div')
  paper.className = 'MuiDialog-paper'
  const railHead = document.createElement('header')
  railHead.className = 'ui-rail-header'
  railHead.getBoundingClientRect = () => ({ height: 40 })
  const railClose = document.createElement('button')
  railClose.className = 'ui-header-close-control'
  railClose.setAttribute('tabindex', '0')
  const closeClicks = []
  railClose.addEventListener('click', () => closeClicks.push('close'))
  railHead.append(railClose)
  paper.append(railHead)
  app.append(paper)

  useRailChrome(app)
  useRailChrome(app)
  const currentBar = paper.querySelector('.ui-modal-rail-chrome')
  paper.append(currentBar.cloneNode(true))
  useRailChrome(app)
  expect([...paper.querySelectorAll('.ui-modal-rail-chrome')]).toEqual([
    currentBar,
  ])
  expect(paper.querySelector('.ui-modal-rail-chrome')).toBeTruthy()
  paper.querySelector('[data-ui-modal-menu]').click()
  expect(menuClicks).toEqual(['menu'])
  paper.querySelector('[data-ui-rail-close]').click()
  expect(closeClicks).toEqual(['close'])
  const misplacedClose = paper.querySelector('[data-ui-rail-close]')
  chrome.append(misplacedClose)
  useRailChrome(app)
  expect(paper.querySelector('[data-ui-rail-close]')).toBe(misplacedClose)

  app.querySelector('.mobile-resources').setAttribute('aria-label', 'gold')
  await Promise.resolve()

  railClose.disabled = true
  useRailChrome(app)
  const railCloseBtn = paper.querySelector('[data-ui-rail-close]')
  railCloseBtn.disabled = false
  railCloseBtn.click()
  expect(closeClicks).toEqual(['close'])

  const secondClose = document.createElement('button')
  secondClose.className = 'ui-header-close-control'
  railClose.remove()
  railHead.append(secondClose)
  useRailChrome(app)
  const formerMenu = paper.querySelector('[data-ui-modal-menu]')

  Object.defineProperty(app, 'clientWidth', { configurable: true, value: 390 })
  Object.defineProperty(app, 'clientHeight', { configurable: true, value: 844 })
  useRailChrome(app)
  expect(paper.querySelector('.ui-modal-rail-chrome')).toBeNull()
  expect(formerMenu.isConnected).toBe(false)
  formerMenu.click()
  expect(menuClicks).toEqual(['menu'])

  Object.defineProperty(app, 'clientWidth', { configurable: true, value: 844 })
  Object.defineProperty(app, 'clientHeight', { configurable: true, value: 390 })
  secondClose.remove()
  useRailChrome(app)
  expect(paper.querySelector('.ui-modal-rail-chrome')).not.toBeNull()

  paper.querySelector('.ui-modal-rail-chrome').remove()
  app.querySelector('.mobile-resources').remove()
  useRailChrome(app)
  expect(paper.querySelector('.ui-modal-rail-chrome')).toBeTruthy()
})
