import { screen, userEvent, within } from 'storybook/test'
import { it, expect, vi, afterEach } from 'vitest'
import {
  applyScreenComponents,
  refreshScreenComponents,
  installScreenComponents,
  useScreenComponents,
} from '../../web/ui/screen.mjs'
import {
  useChoiceTile,
  useTabs,
  useQuantityStepper,
  useScreenControls,
  useNavigation,
  placeMithrilAction,
  setClickHandler,
} from '../../web/ui/controls.mjs'
import { localeSession } from '../../web/locale-state.mjs'
import { announceGameEvent, signalWindow } from './browser-signal-fixtures.mjs'

const defaultLanguage = localeSession.language

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  installScreenComponents().dispose()
  localeSession.language = defaultLanguage
  document.body.innerHTML = ''
})

it('applies screen contracts, synthetic header closes, return deduplication, docks and observers', async () => {
  applyScreenComponents(document.createElement('div'))

  const app = document.createElement('div')

  app.id = 'mobile-app'
  app.dataset.mode = 'town'
  Object.defineProperty(app, 'clientWidth', { configurable: true, value: 844 })
  Object.defineProperty(app, 'clientHeight', { configurable: true, value: 390 })

  const top = document.createElement('div')

  top.className = 'mobile-top'
  top.innerHTML =
    '<button id="game-menu-toggle"></button><div class="mobile-resources"></div><div class="mobile-calendar" data-recruit-days="3"></div>'
  Object.defineProperty(top, 'getBoundingClientRect', {
    value: () => ({ height: 40 }),
  })
  app.append(top)

  const homeNoHeader = document.createElement('div')

  homeNoHeader.className = 'mobile-menu'
  app.append(homeNoHeader)
  applyScreenComponents(homeNoHeader)

  const lobby = document.createElement('div')

  lobby.className = 'mobile-menu'
  lobby.dataset.kind = 'lobby'
  lobby.innerHTML =
    '<div class="wrap"><div class="lobby-intro"><h2>Setup</h2><button data-x="1">Retour</button><button data-x="1">Back</button><button data-other="2">Back</button></div></div><div class="lobby-scroll"></div><div class="lobby-footer"><button data-ui="back" data-x="1">Back</button></div>'
  app.append(lobby)

  const backClicks = []
  const [, , lobbyFooter] = lobby.children

  lobbyFooter.firstElementChild.addEventListener('click', () =>
    backClicks.push('back'),
  )
  applyScreenComponents(lobby)
  await userEvent.click(within(lobby).getByText('✕'))

  expect(backClicks).toEqual(['back'])
  expect(within(lobby).getByText('✕').dataset.ui).toBe('back')

  const onlineLogin = document.createElement('section')

  onlineLogin.className = 'online-login'
  onlineLogin.innerHTML =
    '<form><header><h2>Login</h2><button data-close>Back</button></header><button type="submit">Go</button></form>'
  app.append(onlineLogin)
  applyScreenComponents(onlineLogin)

  const loginDock = onlineLogin.firstElementChild.lastElementChild

  expect(loginDock.tagName).toBe('FOOTER')
  expect(loginDock.classList.contains('ui-action-dock')).toBe(true)

  const onlineLobby = document.createElement('section')

  onlineLobby.className = 'online-lobby'
  onlineLobby.innerHTML =
    '<header><h2>Online</h2><button data-room-action="classic">Classic</button></header><div class="online-lobby-body"></div><div class="online-lobby-actions"><div class="ui-action-group"></div><button data-room-action="back">Exit</button></div>'
  app.append(onlineLobby)
  applyScreenComponents(onlineLobby)

  expect(within(onlineLobby).getByText('✕')).toBeTruthy()

  const sheet = document.createElement('section')

  sheet.className = 'mobile-sheet'
  sheet.innerHTML =
    '<header class="sheet-head"><h2>Recruit</h2><button data-ui="close-sheet">✕</button></header><div class="wrap"><div class="recruit-batch-actions"><button data-ui="sheet-back">Back</button></div></div>'
  app.append(sheet)
  applyScreenComponents(sheet)

  expect(within(sheet).getAllByText('Back')).toHaveLength(1)

  const tavern = document.createElement('section')

  tavern.className = 'mobile-tavern'
  tavern.innerHTML =
    '<header class="tavern-header"><h2>Tavern</h2><button data-tavern-close>✕</button></header><div class="tavern-heroes"></div><p class="tavern-status">Status</p><div class="tavern-extras"></div>'
  app.append(tavern)
  applyScreenComponents(tavern)

  expect(within(tavern).getByText('Status').parentElement.className).toContain(
    'tavern-extras',
  )
})

it('applies modal layouts, hero docks, exchange docks and MutationObserver refresh', async () => {
  const frames = []

  vi.stubGlobal('requestAnimationFrame', (callback) => {
    frames.push(callback)

    return frames.length
  })

  const app = document.createElement('div')

  app.id = 'mobile-app'
  app.dataset.mode = 'town'

  const tavern = document.createElement('section')

  tavern.className = 'mobile-tavern'
  app.append(tavern)

  const commander = document.createElement('section')

  commander.className = 'dialog-presentation'
  commander.dataset.kind = 'commander'
  commander.innerHTML =
    '<header><h2>Cmd</h2></header><div class="commander-tree"></div><footer><button data-dialog-confirm>OK</button></footer>'
  app.append(commander)
  applyScreenComponents(commander)

  const [, tree] = commander.children

  expect(tree.className).toBe('commander-tree ui-modal-content')

  const hero = document.createElement('section')

  hero.className = 'hero-equipment-page'
  hero.innerHTML =
    '<header class="hero-card-head"><h2>Hero</h2><button data-hero-close>✕</button></header><div class="hero-primary"></div><nav class="hero-bag-tabs"><button data-hero-tab="worn" aria-pressed="true">Worn</button></nav><div class="hero-army-dock-tools"><button>A</button><button>B</button></div>'
  app.append(hero)

  const handle = useScreenComponents(hero)

  handle.refresh()

  const exchange = document.createElement('section')

  exchange.className = 'hero-exchange-page'
  exchange.innerHTML =
    '<header class="exchange-toolbar"><h2>Ex</h2><button data-exchange-close>✕</button></header><div class="exchange-actions"><button data-exchange-details>Det</button><button>1</button><button>2</button><button>3</button><button>4</button></div>'
  app.append(exchange)
  document.body.append(app)
  refreshScreenComponents(exchange)

  const session = installScreenComponents(document.body)
  const textNode = document.createTextNode('updated')

  tavern.append(textNode)

  const dynDialog = document.createElement('dialog')

  tavern.append(dynDialog)
  await Promise.resolve()
  await Promise.resolve()
  announceGameEvent('goonk-language')
  signalWindow('resize')
  signalWindow('resize')

  while (frames.length) frames.shift()()

  session.refresh()
  session.dispose()
})

it('wires controls, tabs, steppers, navigation docks, mithril placement and rail chrome', async () => {
  const app = document.createElement('div')

  app.id = 'mobile-app'
  app.dataset.mode = 'map'
  Object.defineProperty(app, 'clientWidth', { configurable: true, value: 844 })
  Object.defineProperty(app, 'clientHeight', { configurable: true, value: 390 })
  app.innerHTML =
    '<div class="mobile-top"><button id="game-menu-toggle"></button><div class="mobile-resources"></div><div class="mobile-calendar" data-recruit-days="2"></div></div>' +
    '<div class="scene-tools"><button data-mithril-open>M</button></div>' +
    '<div id="mobile-overview"></div>' +
    '<nav class="mobile-nav"><button data-ui="move">Move</button><button data-ui="heroes">Heroes</button><button data-ui="endturn">End</button><button data-ui="towns">Towns</button><button data-ui="hero-exchange">Ex</button></nav>' +
    '<div class="controls-box"><input type="hidden"><label><input type="checkbox"></label><input type="range"><div class="amount-row"><input type="number"></div><textarea></textarea><summary>More</summary><button class="army-upgrade-all">Up</button><button class="spell-tile">Sp</button><button data-hero-cancel>X</button><button data-hero-move>Y</button><button class="ui-icon-button">I</button><button class="MuiTab-root">T</button><div class="tabs-bar"><button data-school="air">Air</button><button data-school="fire">Fire</button><button>Other</button></div><div class="hall-quantity"><button>-</button><button>+</button></div></div>'
  document.body.append(app)

  const [, tools, overview, nav, box] = app.children

  useScreenControls(box)

  const school = (name) => screen.getByRole('button', { name })

  for (const [from, key, reached] of [
    ['Air', 'ArrowRight', 'Fire'],
    ['Fire', 'Home', 'Air'],
    ['Air', 'End', 'Fire'],
    ['Fire', 'ArrowLeft', 'Air'],
  ]) {
    school(from).focus()
    await userEvent.keyboard(`{${key}}`)

    expect(document.activeElement).toBe(school(reached))
  }

  useChoiceTile(document.createElement('button'))
  useQuantityStepper(within(box).getByText('+').parentElement)
  useTabs(document.createElement('div'))

  useNavigation(nav)
  Object.defineProperty(app, 'clientHeight', { configurable: true, value: 700 })
  useNavigation(nav)

  tools.getBoundingClientRect = () => ({
    left: 0,
    right: 200,
    top: 0,
    bottom: 50,
    width: 200,
    height: 50,
  })
  overview.getBoundingClientRect = () => ({
    left: 100,
    right: 300,
    top: 0,
    bottom: 50,
    width: 200,
    height: 50,
  })

  expect(placeMithrilAction(app)).toBe(true)

  useNavigation(nav)
  overview.getBoundingClientRect = () => ({
    left: 400,
    right: 500,
    top: 0,
    bottom: 50,
    width: 100,
    height: 50,
  })

  expect(placeMithrilAction(app)).toBe(false)
  expect(placeMithrilAction(document.createElement('div'))).toBe(false)

  app.dataset.mode = 'town'
  useNavigation(nav)
  app.dataset.mode = 'battle'
  useNavigation(nav)
  app.dataset.mode = 'menu'
  useNavigation(nav)

  const btn = document.createElement('button')
  const prevented = vi.fn()

  setClickHandler(btn, () => false)
  setClickHandler(btn, () => false)
  btn.addEventListener('click', (event) => prevented(event.defaultPrevented))
  btn.click()

  expect(prevented).toHaveBeenCalledExactlyOnceWith(true)

  setClickHandler(btn, null)
  btn.click()

  expect(prevented).toHaveBeenLastCalledWith(false)
})

it('adds an action area to a screen that has none', () => {
  const lobby = document.createElement('section')

  lobby.className = 'online-lobby'
  lobby.innerHTML =
    '<header><h2>Online</h2><button data-room-action="classic">Classic</button></header><div class="online-lobby-body"></div>'
  document.body.append(lobby)
  applyScreenComponents(lobby)

  const actions = within(lobby).getByRole('contentinfo')

  expect(within(actions).getByText('Classic')).toBeTruthy()
})
