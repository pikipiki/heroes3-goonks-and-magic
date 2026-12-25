import { screen, userEvent, within } from 'storybook/test'
import { afterEach, expect, it } from 'vitest'
import {
  dismissMithrilAction,
  placeMithrilAction,
  useNavigation,
  useTabs,
} from '../../web/ui/controls.mjs'
import { installScreenComponents } from '../../web/ui/screen.mjs'

afterEach(() => {
  installScreenComponents().dispose()
  document.body.innerHTML = ''
})

const named = (name) => screen.queryByRole('button', { name })

const moreButton = () => named('More actions')

function mapApp(navMarkup) {
  const app = document.createElement('div')

  app.id = 'mobile-app'
  app.dataset.mode = 'map'
  Object.defineProperty(app, 'clientWidth', { value: 390 })
  Object.defineProperty(app, 'clientHeight', { value: 844 })
  app.innerHTML = `<nav class="mobile-nav">${navMarkup}</nav>`
  document.body.append(app)

  return app.firstElementChild
}

it('docks the map navigation around Mithril even when a kept action is missing', () => {
  const nav = mapApp(
    '<button data-ui="move">Move</button><button data-ui="endturn">End</button><button data-mithril-open>M</button><button data-ui="heroes">Heroes</button>',
  )

  useNavigation(nav)

  const more = moreButton()

  expect(more.parentElement).toBe(nav)
  expect(named('Towns')).toBeNull()
  expect(more.previousElementSibling.dataset.ui).toBe('endturn')
})

it('docks a crowded map navigation and unfolds a short one', () => {
  const crowded = mapApp(
    '<button data-ui="move">Move</button><button data-ui="heroes">Heroes</button><button data-ui="endturn">End</button><button data-ui="towns">Towns</button><button data-ui="spells">Spells</button>',
  )

  useNavigation(crowded)

  expect(crowded.classList.contains('ui-action-dock')).toBe(true)

  for (const button of within(crowded).getAllByRole('button').slice(2))
    button.remove()

  crowded.append(document.createElement('span'))

  const hidden = document.createElement('button')

  hidden.hidden = true
  crowded.append(hidden)
  useNavigation(crowded)

  expect(crowded.classList.contains('ui-action-dock')).toBe(false)
})

it('ignores other keys in a tab group', async () => {
  const group = document.createElement('div')

  group.innerHTML =
    '<button aria-pressed="true">One</button><button aria-pressed="false">Two</button>'
  document.body.append(group)
  useTabs(group, 'button')

  const [first, second] = group.children

  first.focus()
  await userEvent.keyboard('a')

  expect(document.activeElement).toBe(first)
  expect(second.tabIndex).toBe(-1)
})

it('leaves tabs already owned by Material UI unchanged', () => {
  const owner = document.createElement('div')

  owner.className = 'MuiTabs-root'
  owner.innerHTML = '<div><button aria-pressed="true">One</button></div>'
  document.body.append(owner)

  const [group] = owner.children

  useTabs(group, 'button')

  expect(group.hasAttribute('role')).toBe(false)
  expect(named('One').classList.contains('ui-tab')).toBe(false)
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
  const [tools, overview] = app.children

  tools.getBoundingClientRect = () => box
  overview.getBoundingClientRect = () => box

  expect(placeMithrilAction(app)).toBe(true)
  expect(placeMithrilAction(app)).toBe(true)
  expect(named('M').parentElement.tagName).toBe('NAV')

  overview.remove()

  expect(placeMithrilAction(app)).toBe(false)
  expect(placeMithrilAction(app)).toBe(false)
  expect(named('M').parentElement).toBe(tools)
})

async function openMithrilMenu() {
  const nav = mapApp(
    '<button data-ui="move">Move</button><button data-ui="heroes">Heroes</button><button data-ui="endturn">End</button><button data-ui="towns">Towns</button>',
  )
  const app = nav.parentElement

  app.insertAdjacentHTML(
    'afterbegin',
    '<div class="scene-tools"><button data-mithril-open>M</button></div><div id="mobile-overview"></div>',
  )

  const [tools, overview] = app.children
  const mithril = tools.firstElementChild

  Object.defineProperty(mithril, 'offsetWidth', { value: 44 })

  const box = { top: 0, bottom: 60, left: 0, right: 200 }

  tools.getBoundingClientRect = () => ({
    ...box,
    right: mithril.parentElement === tools ? 200 : 150,
  })

  const place = { left: 195 }

  overview.getBoundingClientRect = () => ({
    ...box,
    left: place.left,
    right: place.left + 122,
  })

  expect(placeMithrilAction(app)).toBe(true)

  useNavigation(nav)
  await userEvent.click(moreButton())

  expect(screen.getByRole('menuitem', { name: 'M' })).toBe(mithril)
  expect(placeMithrilAction(app)).toBe(true)

  return { app, nav, tools, mithril, place }
}

it('unfolds the map controls when Mithril leaves an open Plus menu', async () => {
  const { app, nav, tools, mithril, place } = await openMithrilMenu()

  place.left = 209

  expect(placeMithrilAction(app)).toBe(false)
  expect(mithril.parentElement).toBe(tools)
  expect(mithril.getAttribute('role')).toBeNull()
  expect(moreButton().getAttribute('aria-expanded')).toBe('false')

  useNavigation(nav)

  expect(moreButton()).toBeNull()
  expect(named('Heroes').parentElement).toBe(nav)
})

it('closes the open Plus menu when the Mithril action is dismissed', async () => {
  const { app, mithril } = await openMithrilMenu()

  expect(moreButton()).toBeNull()

  dismissMithrilAction(app, mithril)

  expect(mithril.getAttribute('role')).toBeNull()
  expect(moreButton().getAttribute('aria-expanded')).toBe('false')
})
