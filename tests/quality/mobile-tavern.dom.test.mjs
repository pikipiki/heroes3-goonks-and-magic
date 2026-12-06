import { afterEach, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { localeSession } from '../../web/locale-state.mjs'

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
      return root.querySelector('.mobile-tavern')
    },
  }
}

it('renders heroes, cost, extras and sends tavern commands', () => {
  const view = mountTavern()
  view.tavern.update({ mode: 'map' })
  expect(view.panel).toBeNull()
  view.tavern.update(tavernState())
  expect(view.root.hasAttribute('data-mobile-tavern')).toBe(true)
  expect(view.panel.querySelector('.tavern-cost').textContent).toMatch(
    /2,500 gold per hero/,
  )
  expect(view.panel.querySelectorAll('.tavern-hero')).toHaveLength(3)
  expect(view.panel.querySelector('.tavern-hero p').textContent).toBe(
    'Knight · Lv. 3',
  )
  expect(view.panel.querySelector('[data-tavern-recruit="1"]').disabled).toBe(
    true,
  )
  expect(view.panel.querySelector('.tavern-status')).toBeNull()
  view.panel.querySelector('[data-tavern-close]').click()
  expect(view.command).toHaveBeenLastCalledWith(40)
  view.panel.querySelector('[data-tavern-equipment="2"]').click()
  expect(view.command).toHaveBeenLastCalledWith(72, 2)
  view.panel.querySelector('[data-tavern-recruit="0"]').click()
  expect(view.command).toHaveBeenLastCalledWith(86, 0, 12)
  view.panel.querySelector('[data-tavern-extra="thievesGuild"]').click()
  expect(view.pointer).toHaveBeenLastCalledWith({ x: 25, y: 25 }, 1)
  view.panel.querySelector('[data-tavern-extra="invite"]').click()
  expect(view.pointer).toHaveBeenLastCalledWith({ x: 120, y: 210 }, 1)
  view.panel.querySelector('[data-ui-accordion]').open = true
  view.tavern.update(tavernState({ turn: false }))
  expect(view.panel.querySelector('[data-ui-accordion]').open).toBe(true)
  expect(view.panel.querySelector('.tavern-status').textContent).toBe(
    'You can recruit on your turn.',
  )
  view.tavern.update(tavernState({ turn: false }))
  expect(view.command).toHaveBeenCalledTimes(3)
})

it('guards stale buttons and explains unavailable recruitment in French', () => {
  localeSession.language = 'fr'
  const view = mountTavern()
  view.tavern.update(
    tavernState({}, { canRecruit: false, recruitReason: 'Pas de place' }),
  )
  expect(view.panel.querySelector('.tavern-cost').textContent).toMatch(
    /2 500 or par héros/,
  )
  expect(view.panel.querySelector('.tavern-status').textContent).toBe(
    'Pas de place',
  )
  view.tavern.update(tavernState({}, { canRecruit: false }))
  expect(view.panel.querySelector('.tavern-status').textContent).toBe(
    'Recrutement indisponible.',
  )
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
  expect(view.panel.querySelector('.tavern-extras')).toBeNull()
  stale({ 'data-tavern-extra': 'invite' })
  view.panel.querySelector('h2').click()
  view.tavern.update(
    tavernState({ tavernHeroes: {} }, { cost: undefined, canRecruit: false }),
  )
  expect(view.panel.querySelector('.tavern-heroes').textContent).toMatch(
    /Aucun héros à recruter/,
  )
  expect(view.panel.querySelector('.tavern-status')).toBeNull()
  expect(view.panel.querySelector('.tavern-cost')).toBeNull()
  view.tavern.update({ ...tavernState(), tavern: undefined })
  expect(view.panel.querySelector('[data-tavern-recruit="0"]').disabled).toBe(
    true,
  )
  const closedPanel = view.panel
  const previousClose = closedPanel.querySelector('[data-tavern-close]')
  view.tavern.update({ mode: 'map', tavern: {} })
  expect(view.panel).toBeNull()
  view.tavern.update(tavernState())
  expect(view.panel).not.toBe(closedPanel)
  previousClose.click()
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
  const canvases = [...view.panel.querySelectorAll('canvas')]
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
