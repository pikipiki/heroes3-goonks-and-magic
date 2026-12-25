import { screen, within } from 'storybook/test'
import { afterEach, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { localeSession } from '../../web/locale-state.mjs'
import { playerControls } from './mobile-user-fixtures.mjs'

const portraits = vi.hoisted(() => ({
  hdCreaturePortrait: vi.fn(({ key }) =>
    key === 'goonk:paingpaing' ? { key } : null,
  ),
  paintHDCreature: vi.fn(),
}))

vi.mock('../../web/goonk-hd-portraits.mjs', () => portraits)

const { createMobileTavern } = await import('../../web/mobile-tavern.mjs')

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  localeSession.language = 'en'
  installScreenComponents().dispose()
  document.body.innerHTML = ''
})

const heroes = {
  0: {
    id: 12,
    name: 'Goonk Guardian',
    className: 'Knight',
    level: 3,
    rect: { x: 10, y: 20, w: 50, h: 60 },
  },
  1: {
    id: 'x',
    name: 'Orrin <&>',
    className: 'Ranger',
    rect: { x: 0, y: 0, w: 0, h: 0 },
  },
  2: { id: 14, name: 'Mystery', className: 'Wizard' },
}

function tavernState(extra = {}, tavern = {}) {
  return {
    mode: 'dialog',
    dialogKind: 'tavern',
    turn: true,
    tavern: {
      canRecruit: true,
      cost: 2500,
      thievesGuild: { x: 10, y: 20, w: 31, h: 11 },
      invite: { x: 100, y: 200, w: 40, h: 20 },
      rumor: 'Gold "near" the lake',
      ...tavern,
    },
    tavernHeroes: heroes,
    ...extra,
  }
}

function mountTavern() {
  const root = document.createElement('div')

  root.innerHTML = '<div class="mobile-play"></div>'
  document.body.append(root)

  const command = vi.fn()
  const pointer = vi.fn()
  const tavern = createMobileTavern({ root, command, pointer })

  return {
    root,
    command,
    pointer,
    tavern,
    get panel() {
      return screen.queryByRole('region', { name: /^(?:Tavern|Taverne)$/u })
    },
    player: playerControls(root),
    get status() {
      return within(this.panel).queryByRole('status')
    },
    get heroes() {
      return within(this.panel).queryAllByRole('article')
    },
  }
}

const portraitCanvas = (hero) =>
  within(hero).getByRole('heading').parentElement.previousElementSibling

const perHero = /gold per hero|or par héros/u

it('renders heroes, cost, extras and sends tavern commands', async () => {
  const view = mountTavern()

  view.tavern.update({ mode: 'map' })

  expect(view.panel).toBeNull()

  view.tavern.update(tavernState())

  expect(view.root.hasAttribute('data-mobile-tavern')).toBe(true)
  expect(within(view.panel).getByText(perHero).textContent).toMatch(
    /2,500 gold per hero/,
  )
  expect(view.heroes).toHaveLength(3)
  expect(within(view.heroes[0]).getByRole('paragraph').textContent).toBe(
    'Knight · Lv. 3',
  )
  expect(view.player.button('Recruit Orrin <&>').disabled).toBe(true)
  expect(view.status).toBeNull()

  await view.player.press('Close')

  expect(view.command).toHaveBeenLastCalledWith(40)

  await view.player.press('Equipment of Mystery')

  expect(view.command).toHaveBeenLastCalledWith(72, 2)

  await view.player.press('Recruit Goonk Guardian')

  expect(view.command).toHaveBeenLastCalledWith(86, 0, 12)

  await view.player.press('Thieves’ Guild')

  expect(view.pointer).toHaveBeenLastCalledWith({ x: 25, y: 25 }, 1)

  await view.player.press('Invite a hero')

  expect(view.pointer).toHaveBeenLastCalledWith({ x: 120, y: 210 }, 1)

  const rumor = () => view.player.button('Rumor').getAttribute('aria-expanded')

  expect(rumor()).toBe('false')

  await view.player.press('Rumor')
  view.tavern.update(tavernState({ turn: false }))

  expect(rumor()).toBe('true')
  expect(within(view.panel).getByText('Gold "near" the lake')).toBeTruthy()
  expect(view.status.textContent).toBe('You can recruit on your turn.')

  view.tavern.update(tavernState({ turn: false }))

  expect(view.command).toHaveBeenCalledTimes(3)
})

it('guards stale buttons and explains unavailable recruitment in French', async () => {
  localeSession.language = 'fr'

  const view = mountTavern()

  view.tavern.update(
    tavernState({}, { canRecruit: false, recruitReason: 'Pas de place' }),
  )

  expect(within(view.panel).getByText(perHero).textContent).toMatch(
    /2 500 or par héros/,
  )
  expect(view.status.textContent).toBe('Pas de place')

  view.tavern.update(tavernState({}, { canRecruit: false }))

  expect(view.status.textContent).toBe('Recrutement indisponible.')

  const stale = (attributes) => {
    const button = document.createElement('button')

    for (const [name, value] of Object.entries(attributes))
      button.setAttribute(name, value)

    view.panel.append(button)
    button.click()
  }

  stale({ 'data-tavern-recruit': '0' })
  view.tavern.update(tavernState())
  stale({ 'data-tavern-recruit': '9' })
  stale({ 'data-tavern-recruit': '1' })
  stale({ 'data-tavern-equipment': '9' })
  stale({ 'data-tavern-extra': 'unknown' })
  view.tavern.update(
    tavernState({}, { thievesGuild: undefined, invite: undefined, rumor: '' }),
  )

  expect(within(view.panel).queryByRole('contentinfo')).toBeNull()
  expect(view.player.findButton('Inviter un héros')).toBeNull()

  stale({ 'data-tavern-extra': 'invite' })
  await view.player.user.click(
    within(view.panel).getByRole('heading', { name: 'Taverne' }),
  )
  view.tavern.update(
    tavernState({ tavernHeroes: {} }, { cost: undefined, canRecruit: false }),
  )

  expect(
    within(view.panel).getByLabelText('Héros à recruter').textContent,
  ).toMatch(/Aucun héros à recruter/)
  expect(view.status).toBeNull()
  expect(within(view.panel).queryByText(perHero)).toBeNull()

  view.tavern.update({ ...tavernState(), tavern: undefined })

  expect(view.player.button('Recruter Goonk Guardian').disabled).toBe(true)

  const closedPanel = view.panel
  const previousClose = view.player.button('Fermer')

  view.tavern.update({ mode: 'map', tavern: {} })

  expect(view.panel).toBeNull()

  view.tavern.update(tavernState())

  expect(view.panel).not.toBe(closedPanel)

  await view.player.user.click(previousClose)

  expect(view.command).not.toHaveBeenCalled()
  expect(view.pointer).not.toHaveBeenCalled()
})

it('paints HD portraits or native crops at the display density', () => {
  const view = mountTavern()

  expect(view.tavern.paint({ width: 800, height: 600 })).toBe(false)

  view.tavern.update(tavernState({ tavernHeroes: undefined }))
  view.tavern.update(tavernState())

  const context = { clearRect: vi.fn(), drawImage: vi.fn() }

  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context)
  view.tavern.update(tavernState({ turn: false }))

  const canvases = view.heroes.map(portraitCanvas)

  for (const canvas of canvases) {
    Object.defineProperty(canvas, 'clientWidth', {
      configurable: true,
      value: 58,
    })
    Object.defineProperty(canvas, 'clientHeight', {
      configurable: true,
      value: 64,
    })
  }

  vi.spyOn(canvases[0], 'getBoundingClientRect').mockReturnValue({
    width: 58,
    height: 64,
  })
  vi.spyOn(canvases[1], 'getBoundingClientRect').mockReturnValue({
    width: 58,
    height: 64,
  })
  vi.stubGlobal('devicePixelRatio', 2)

  const source = { width: 1600, height: 1200 }

  expect(view.tavern.paint(source)).toBe(true)
  expect(canvases[0].width).toBe(116)
  expect(canvases[0].classList.contains('tavern-identity__portrait--hd')).toBe(
    true,
  )
  expect(portraits.paintHDCreature).toHaveBeenCalledWith(
    context,
    { key: 'goonk:paingpaing' },
    116,
    128,
  )
  expect(canvases[1].classList.contains('tavern-identity__portrait--hd')).toBe(
    false,
  )
  expect(canvases[2].width).toBe(116)

  vi.stubGlobal('devicePixelRatio', 0)
  heroes[1].rect = { x: 5, y: 6, w: 7, h: 8 }
  view.tavern.paint(source)

  expect(canvases[1].width).toBe(58)
  expect(context.drawImage).toHaveBeenCalledWith(
    source,
    10,
    12,
    14,
    16,
    0,
    0,
    58,
    64,
  )

  heroes[1].rect = { x: 0, y: 0, w: 0, h: 0 }
})
