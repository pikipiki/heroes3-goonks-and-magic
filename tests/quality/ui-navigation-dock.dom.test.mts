import { screen, userEvent, within } from 'storybook/test'
import { afterEach, expect, it } from 'vitest'
import {
  dismissMithrilAction,
  placeMithrilAction,
  useNavigation,
  useTabs,
} from '../../web/ui/controls.mjs'
import { installScreenComponents } from '../../web/ui/screen.mjs'
import { required } from '../../src/browser/required-value.mts'

interface RectLike {
  left: number
  right: number
  top: number
  bottom: number
}

type RectElement = Omit<Element, 'getBoundingClientRect'> & {
  getBoundingClientRect: () => RectLike
}

interface OpenMithrilMenuResult {
  app: HTMLElement
  nav: HTMLElement
  tools: RectElement
  mithril: HTMLButtonElement
  place: { left: number }
}

afterEach((): void => {
  installScreenComponents().dispose()
  document.body.innerHTML = ''
})

const named = (name: string): HTMLButtonElement | null =>
  screen.queryByRole<HTMLButtonElement>('button', { name })

const moreButton = (): HTMLButtonElement | null => named('More actions')

function mapApp(navMarkup: string): HTMLElement {
  const app = document.createElement('div')

  app.id = 'mobile-app'
  app.dataset.mode = 'map'
  Object.defineProperty(app, 'clientWidth', { value: 390 })
  Object.defineProperty(app, 'clientHeight', { value: 844 })
  app.innerHTML = `<nav class="mobile-nav">${navMarkup}</nav>`
  document.body.append(app)

  if (!(app.firstElementChild instanceof HTMLElement)) {
    throw new Error('Missing navigation element')
  }

  return app.firstElementChild
}

it('docks the map navigation around Mithril even when a kept action is missing', (): void => {
  const nav = mapApp(
    '<button data-ui="move">Move</button><button data-ui="endturn">End</button><button data-mithril-open>M</button><button data-ui="heroes">Heroes</button>',
  )

  useNavigation(nav)

  const more = moreButton()

  if (more === null) {
    throw new Error('Missing more button')
  }

  expect(more.parentElement).toBe(nav)
  expect(named('Towns')).toBeNull()

  if (!(more.previousElementSibling instanceof HTMLElement)) {
    throw new Error('Missing previous sibling')
  }

  expect(more.previousElementSibling.dataset.ui).toBe('endturn')
})

it('docks a crowded map navigation and unfolds a short one', (): void => {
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

it('ignores other keys in a tab group', async (): Promise<void> => {
  const group = document.createElement('div')

  group.innerHTML =
    '<button aria-pressed="true">One</button><button aria-pressed="false">Two</button>'
  document.body.append(group)
  useTabs(group, 'button')

  const [first, second] = group.children

  if (!(first instanceof HTMLButtonElement)) {
    throw new Error('Missing first tab')
  }

  if (!(second instanceof HTMLButtonElement)) {
    throw new Error('Missing second tab')
  }

  first.focus()
  await userEvent.keyboard('a')

  expect(document.activeElement).toBe(first)
  expect(second.tabIndex).toBe(-1)
})

it('leaves tabs already owned by Material UI unchanged', (): void => {
  const owner = document.createElement('div')

  owner.className = 'MuiTabs-root'
  owner.innerHTML = '<div><button aria-pressed="true">One</button></div>'
  document.body.append(owner)

  const [group] = owner.children

  if (!(group instanceof HTMLElement)) {
    throw new Error('Missing tab group')
  }

  useTabs(group, 'button')

  expect(group.hasAttribute('role')).toBe(false)

  const currentOneButton = named('One')

  if (currentOneButton === null) {
    throw new Error('Missing One button')
  }

  expect(currentOneButton.classList.contains('ui-tab')).toBe(false)
})

it('keeps the Mithril action in the navigation while the overlap lasts', (): void => {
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
  const [tools, overview]: Iterable<RectElement | undefined> = app.children

  if (tools === undefined) {
    throw new Error('Missing scene tools')
  }

  if (overview === undefined) {
    throw new Error('Missing mobile overview')
  }

  tools.getBoundingClientRect = () => box
  overview.getBoundingClientRect = () => box

  expect(placeMithrilAction(app)).toBe(true)
  expect(placeMithrilAction(app)).toBe(true)

  const currentMithrilButtonNav = named('M')

  if (currentMithrilButtonNav === null) {
    throw new Error('Missing Mithril control')
  }

  if (currentMithrilButtonNav.parentElement === null) {
    throw new Error('Missing Mithril parent')
  }

  expect(currentMithrilButtonNav.parentElement.tagName).toBe('NAV')

  overview.remove()

  expect(placeMithrilAction(app)).toBe(false)
  expect(placeMithrilAction(app)).toBe(false)

  const currentMithrilButtonParent = named('M')

  if (currentMithrilButtonParent === null) {
    throw new Error('Missing Mithril control')
  }

  expect(currentMithrilButtonParent.parentElement).toBe(tools)
})

async function openMithrilMenu(): Promise<OpenMithrilMenuResult> {
  const nav = mapApp(
    '<button data-ui="move">Move</button><button data-ui="heroes">Heroes</button><button data-ui="endturn">End</button><button data-ui="towns">Towns</button>',
  )
  const app = nav.parentElement

  if (app === null) {
    throw new Error('Missing app parent')
  }

  app.insertAdjacentHTML(
    'afterbegin',
    '<div class="scene-tools"><button data-mithril-open>M</button></div><div id="mobile-overview"></div>',
  )

  const [tools, overview]: Iterable<RectElement | undefined> = app.children

  if (tools === undefined) {
    throw new Error('Missing scene tools')
  }

  if (overview === undefined) {
    throw new Error('Missing mobile overview')
  }

  const mithril = tools.firstElementChild

  if (!(mithril instanceof HTMLButtonElement)) {
    throw new Error('Missing Mithril control')
  }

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
  await userEvent.click(required(moreButton(), 'moreButton'))

  expect(screen.getByRole('menuitem', { name: 'M' })).toBe(mithril)
  expect(placeMithrilAction(app)).toBe(true)

  return { app, nav, tools, mithril, place }
}

it('unfolds the map controls when Mithril leaves an open Plus menu', async (): Promise<void> => {
  const { app, nav, tools, mithril, place } = await openMithrilMenu()

  place.left = 209

  expect(placeMithrilAction(app)).toBe(false)
  expect(mithril.parentElement).toBe(tools)
  expect(mithril.getAttribute('role')).toBeNull()

  const currentMorebutton184 = moreButton()

  if (currentMorebutton184 === null) {
    throw new Error('Missing moreButton control')
  }

  expect(currentMorebutton184.getAttribute('aria-expanded')).toBe('false')

  useNavigation(nav)

  expect(moreButton()).toBeNull()

  const currentHeroesButton = named('Heroes')

  if (currentHeroesButton === null) {
    throw new Error('Missing Heroes button')
  }

  expect(currentHeroesButton.parentElement).toBe(nav)
})

it('closes the open Plus menu when the Mithril action is dismissed', async (): Promise<void> => {
  const { app, mithril } = await openMithrilMenu()

  expect(moreButton()).toBeNull()

  dismissMithrilAction(app, mithril)

  expect(mithril.getAttribute('role')).toBeNull()

  const currentMorebutton200 = moreButton()

  if (currentMorebutton200 === null) {
    throw new Error('Missing moreButton control')
  }

  expect(currentMorebutton200.getAttribute('aria-expanded')).toBe('false')
})
