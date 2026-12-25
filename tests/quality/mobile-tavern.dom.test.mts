import { screen, within } from 'storybook/test'
import { afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest'
import { orderCodes } from '../../generated/web/engine/order-codes.mjs'
import { setLanguage } from '../../generated/web/i18n.mjs'
import { createMobileTavern } from '../../generated/web/mobile-tavern.mjs'
import { setupUser } from './mobile-user-fixtures.mjs'
import type {
  TavernHero,
  TavernState,
} from '../../src/browser/engine/tavern-schema.mts'
import type { MobileTavern } from '../../src/browser/mobile-tavern.mts'

const portraits = vi.hoisted(() => ({
  hdCreaturePortrait: vi.fn((portrait: { readonly key: string }) => portrait),
  paintHDCreature: vi.fn(),
}))

vi.mock('../../generated/web/goonk-hd-portraits.mjs', () => portraits)

const TAVERN_NAME = /^(?:Tavern|Taverne)$/u
const PORTRAIT_WIDTH = 58
const PORTRAIT_HEIGHT = 64

const HEROES: Readonly<Record<string, TavernHero>> = {
  0: { id: 12, name: 'Goonk Guardian', className: 'Knight', level: 3 },
  1: {
    id: 13,
    name: 'Orrin <&>',
    className: 'Ranger',
    level: 1,
    rect: { x: 5, y: 6, w: 7, h: 8 },
  },
  2: { id: 14, name: 'Mystery', className: 'Wizard', level: 2 },
}

const OFFER = {
  canRecruit: true,
  cost: 2500,
  thievesGuild: { x: 10, y: 20, w: 31, h: 11 },
  invite: { x: 100, y: 200, w: 40, h: 20 },
  rumor: 'Gold "near" the lake',
}

const command = vi.fn()
const pointer = vi.fn()
const clearRect = vi.fn()
const drawImage = vi.fn()
const context = { clearRect, drawImage }
const painted: HTMLCanvasElement[] = []

interface OpenedTavern {
  readonly root: HTMLElement
  readonly source: HTMLCanvasElement
  readonly tavern: MobileTavern
  readonly receive: (extra?: TavernState) => void
}

function getContext(this: HTMLCanvasElement): typeof context {
  painted.push(this)

  return context
}

function openTavern(): OpenedTavern {
  const root = document.createElement('main')
  const playArea = document.createElement('div')
  const source = document.createElement('canvas')

  root.id = 'mobile-app'
  playArea.className = 'mobile-play'
  source.width = 1600
  source.height = 1200
  root.append(playArea)
  document.body.replaceChildren(root)

  const tavern = createMobileTavern({ root, command, pointer })

  function receive(extra: TavernState = {}): void {
    tavern.update({
      mode: 'dialog',
      dialogKind: 'tavern',
      turn: true,
      tavern: OFFER,
      tavernHeroes: HEROES,
      ...extra,
    })
  }

  return { root, source, tavern, receive }
}

function press(name: string): Promise<void> {
  return setupUser().click(screen.getByRole('button', { name }))
}

beforeAll(() => {
  Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
    value: getContext,
  })
})

beforeEach(() => {
  painted.length = 0
  vi.clearAllMocks()
})

afterEach(() => {
  document.body.replaceChildren()
  setLanguage('en')
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

it('renders heroes, cost, extras and sends tavern commands', async () => {
  const { root, tavern, receive } = openTavern()

  tavern.update({ mode: 'map' })

  expect(screen.queryByRole('region', { name: TAVERN_NAME })).toBeNull()

  receive()

  const panel = screen.getByRole('region', { name: TAVERN_NAME })
  const [knight] = within(panel).getAllByRole('article')

  expect(root.dataset).toHaveProperty('mobileTavern')
  expect(within(panel).getByText('2,500 gold per hero')).toBeTruthy()
  expect(within(panel).getAllByRole('article')).toHaveLength(3)
  expect(knight?.textContent).toContain('Knight · Lv. 3')
  expect(within(panel).queryByRole('status')).toBeNull()

  await press('Close')

  expect(command).toHaveBeenLastCalledWith(orderCodes.closeTavern)

  await press('Equipment of Mystery')

  expect(command).toHaveBeenLastCalledWith(orderCodes.inspectTavernHero, 2)

  await press('Recruit Goonk Guardian')

  expect(command).toHaveBeenLastCalledWith(orderCodes.recruitHero, 0, 12)

  await press('Thieves’ Guild')

  expect(pointer).toHaveBeenLastCalledWith({ x: 25, y: 25 }, 1)

  await press('Invite a hero')

  expect(pointer).toHaveBeenLastCalledWith({ x: 120, y: 210 }, 1)

  await press('Rumor')
  receive({ turn: false })

  expect((await screen.findByRole('status')).textContent).toBe(
    'You can recruit on your turn.',
  )
  expect(screen.getByText('Gold "near" the lake')).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Rumor' })).toHaveProperty(
    'ariaExpanded',
    'true',
  )
  expect(command).toHaveBeenCalledTimes(3)
})

it('guards stale buttons and explains unavailable recruitment in French', async () => {
  const { tavern, receive } = openTavern()
  const blocked = { cost: 2500, canRecruit: false }

  setLanguage('fr')
  receive({ tavern: { ...blocked, recruitReason: 'Pas de place' } })

  expect(screen.getByText(/2\s500 or par héros/u)).toBeTruthy()
  expect(screen.getByRole('status').textContent).toBe('Pas de place')
  expect(screen.queryByRole('contentinfo')).toBeNull()

  receive({ tavern: blocked })

  expect(await screen.findByText('Recrutement indisponible.')).toBeTruthy()
  expect(
    screen.getByRole('button', { name: 'Recruter Goonk Guardian' }),
  ).toHaveProperty('disabled', true)

  receive({ tavern: blocked, tavernHeroes: {} })
  receive({ tavern: blocked, tavernHeroes: {} })

  expect(await screen.findByText('Aucun héros à recruter.')).toBeTruthy()
  expect(screen.queryByRole('status')).toBeNull()

  const closedPanel = screen.getByRole('region', { name: TAVERN_NAME })
  const previousClose = screen.getByRole('button', { name: 'Fermer' })

  tavern.update({ mode: 'map' })

  expect(closedPanel.isConnected).toBe(false)

  receive()

  expect(screen.getAllByRole('region', { name: TAVERN_NAME })).toHaveLength(1)

  await setupUser().click(previousClose)

  expect(command).not.toHaveBeenCalled()
  expect(pointer).not.toHaveBeenCalled()
})

it('keeps the last valid state when the engine sends an unreadable one', () => {
  const { tavern, receive } = openTavern()
  const report = vi.fn()

  vi.stubGlobal('reportError', report)
  receive()
  tavern.update({ mode: 'dialog', dialogKind: 'tavern', tavern: 'broken' })

  expect(report).toHaveBeenCalledOnce()
  expect(screen.getAllByRole('article')).toHaveLength(3)
})

it('paints HD portraits or native crops at the display density', async () => {
  const { source, tavern, receive } = openTavern()

  expect(tavern.paint(source)).toBe(false)

  receive({ tavernHeroes: {} })
  receive()
  await screen.findByRole('heading', { name: 'Mystery' })

  expect(tavern.paint(source)).toBe(true)
  expect(painted).toHaveLength(2)

  const [guardian, ranger] = painted

  expect(ranger).toMatchObject({ width: 116, height: 128 })
  expect(guardian?.className).toContain('tavern-identity__portrait--hd')
  expect(ranger?.className).not.toContain('portrait--hd')
  expect(portraits.paintHDCreature).toHaveBeenCalledExactlyOnceWith(
    context,
    { key: 'goonk:paingpaing' },
    ...[116, 128],
  )

  vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(
    PORTRAIT_WIDTH,
  )
  vi.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(
    PORTRAIT_HEIGHT,
  )
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(
    new DOMRect(0, 0, PORTRAIT_WIDTH, PORTRAIT_HEIGHT),
  )
  vi.stubGlobal('devicePixelRatio', 2)
  tavern.paint(source)

  expect(ranger).toMatchObject({ width: 116, height: 128 })

  vi.stubGlobal('devicePixelRatio', 0)
  tavern.paint(source)

  expect(ranger).toMatchObject({
    width: PORTRAIT_WIDTH,
    height: PORTRAIT_HEIGHT,
  })
  expect(drawImage).toHaveBeenLastCalledWith(
    source,
    ...[10, 12, 14, 16],
    ...[0, 0, PORTRAIT_WIDTH, PORTRAIT_HEIGHT],
  )
})
