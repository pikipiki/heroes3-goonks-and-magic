import { afterEach, expect, it } from 'vitest'
import {
  placeMithrilAction,
  useNavigation,
  useTabs,
} from '../../web/ui/controls.mjs'
import { installScreenComponents } from '../../web/ui/screen.mjs'

afterEach(() => {
  installScreenComponents().dispose()
  document.body.innerHTML = ''
})

function mapApp(navMarkup) {
  const app = document.createElement('div')
  app.id = 'mobile-app'
  app.dataset.mode = 'map'
  Object.defineProperty(app, 'clientWidth', { value: 390 })
  Object.defineProperty(app, 'clientHeight', { value: 844 })
  app.innerHTML = `<nav class="mobile-nav">${navMarkup}</nav>`
  document.body.append(app)
  return app.querySelector('nav')
}

it('docks the map navigation around Mithril even when a kept action is missing', () => {
  const nav = mapApp(
    '<button data-ui="move">Move</button><button data-ui="endturn">End</button><button data-mithril-open>M</button><button data-ui="heroes">Heroes</button>',
  )
  useNavigation(nav)
  const more = nav.querySelector(':scope>.ui-overflow-trigger')
  expect(more).not.toBeNull()
  expect(nav.querySelector('[data-ui=towns]')).toBeNull()
  expect(more.previousElementSibling.dataset.ui).toBe('endturn')
})

it('docks a crowded map navigation and unfolds a short one', () => {
  const crowded = mapApp(
    '<button data-ui="move">Move</button><button data-ui="heroes">Heroes</button><button data-ui="endturn">End</button><button data-ui="towns">Towns</button><button data-ui="spells">Spells</button>',
  )
  useNavigation(crowded)
  expect(crowded.classList.contains('ui-action-dock')).toBe(true)
  for (const button of [...crowded.querySelectorAll(':scope>button')].slice(2))
    button.remove()
  crowded.append(document.createElement('span'))
  const hidden = document.createElement('button')
  hidden.hidden = true
  crowded.append(hidden)
  useNavigation(crowded)
  expect(crowded.classList.contains('ui-action-dock')).toBe(false)
})

it('ignores other keys in a tab group', () => {
  const group = document.createElement('div')
  group.innerHTML =
    '<button aria-pressed="true">One</button><button aria-pressed="false">Two</button>'
  document.body.append(group)
  useTabs(group, 'button')
  const [first, second] = group.querySelectorAll('button')
  first.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', bubbles: true }))
  expect(second.tabIndex).toBe(-1)
})

it('keeps the Mithril action in the navigation while the overlap lasts', () => {
  const app = document.createElement('div')
  app.dataset.mode = 'map'
  app.innerHTML =
    '<div class="scene-tools"><button data-mithril-open>M</button></div><div id="mobile-overview"></div><nav class="mobile-nav"></nav>'
  document.body.append(app)
  const box = {
    left: 0,
    right: 200,
    top: 0,
    bottom: 50,
    width: 200,
    height: 50,
  }
  app.querySelector('.scene-tools').getBoundingClientRect = () => box
  app.querySelector('#mobile-overview').getBoundingClientRect = () => box
  expect(placeMithrilAction(app)).toBe(true)
  expect(placeMithrilAction(app)).toBe(true)
  expect(app.querySelector('[data-mithril-open]').parentElement.tagName).toBe(
    'NAV',
  )
  app.querySelector('#mobile-overview').hidden = true
  expect(placeMithrilAction(app)).toBe(false)
  expect(placeMithrilAction(app)).toBe(false)
  expect(app.querySelector('[data-mithril-open]').parentElement.className).toBe(
    'scene-tools',
  )
})

it('unfolds the map controls when Mithril leaves an open Plus menu', () => {
  const nav = mapApp(
    '<button data-ui="move">Move</button><button data-ui="heroes">Heroes</button><button data-ui="endturn">End</button><button data-ui="towns">Towns</button>',
  )
  const app = nav.parentElement
  app.insertAdjacentHTML(
    'afterbegin',
    '<div class="scene-tools"><button data-mithril-open>M</button></div><div id="mobile-overview"></div>',
  )
  const tools = app.querySelector('.scene-tools')
  const overview = app.querySelector('#mobile-overview')
  const mithril = tools.firstElementChild
  Object.defineProperty(mithril, 'offsetWidth', { value: 44 })
  const box = { top: 0, bottom: 60, left: 0, right: 200 }
  tools.getBoundingClientRect = () => ({
    ...box,
    right: mithril.parentElement === tools ? 200 : 150,
  })
  let left = 195
  overview.getBoundingClientRect = () => ({ ...box, left, right: left + 122 })

  expect(placeMithrilAction(app)).toBe(true)
  useNavigation(nav)
  const more = nav.querySelector('.ui-overflow-trigger')
  more.click()
  expect(mithril.getAttribute('role')).toBe('menuitem')
  expect(placeMithrilAction(app)).toBe(true)

  left = 209
  expect(placeMithrilAction(app)).toBe(false)
  expect(mithril.parentElement).toBe(tools)
  expect(mithril.getAttribute('role')).toBeNull()
  useNavigation(nav)
  expect(nav.querySelector('.ui-overflow-trigger')).toBeNull()
  expect(nav.querySelector('[data-ui=heroes]').parentElement).toBe(nav)
})
