import { screen, waitFor, within } from 'storybook/test'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { orderCodes } from '../../generated/web/engine/order-codes.mjs'
import { setLanguage } from '../../generated/web/i18n.mjs'
import { createTownServices } from '../../generated/web/town-services.mjs'
import { setupUser } from './mobile-user-fixtures.mjs'
import type {
  BlacksmithState,
  MachineFleet,
} from '../../src/browser/engine/blacksmith-schema.mts'
import type { Language } from '../../src/browser/locale-state.mts'
import type { TownServices } from '../../src/browser/town-services.mts'

const BALLISTA: BlacksmithState = {
  unit: { name: 'Ballista & <Bolt>' },
  cost: 2500,
  canBuy: true,
  preview: { x: 10, y: 20, w: 100, h: 80 },
}

const FLEET: MachineFleet = { stock: 2, owned: 1, cost: 1500, canBuy: true }
const FORGE_NAME = /^(?:Blacksmith|Forgeron)$/u
const OPENING_TIME = 100
const TOO_EARLY = 179
const REDRAWN = 180
const command = vi.fn()
const drawImage = vi.fn()
const clock = vi.fn(() => OPENING_TIME)

interface OpenedTown {
  readonly root: HTMLElement
  readonly source: HTMLCanvasElement
  readonly services: TownServices
  readonly forge: (extra?: BlacksmithState) => void
}

function getContext(): { readonly drawImage: typeof drawImage } {
  return { drawImage }
}

function openTown(): OpenedTown {
  const root = document.createElement('main')
  const playArea = document.createElement('div')
  const source = document.createElement('canvas')

  root.id = 'mobile-app'
  playArea.className = 'mobile-play'
  source.width = 1600
  source.height = 1200
  root.append(playArea)
  document.body.replaceChildren(root)

  const services = createTownServices({ root, command })

  function forge(extra: BlacksmithState = {}): void {
    services.update({
      mode: 'dialog',
      dialogKind: 'blacksmith',
      blacksmith: { ...BALLISTA, ...extra },
    })
  }

  return { root, source, services, forge }
}

function press(name: string | RegExp): Promise<void> {
  return setupUser().click(screen.getByRole('button', { name }))
}

beforeEach(() => {
  vi.spyOn(performance, 'now').mockImplementation(clock)
  clock.mockReturnValue(OPENING_TIME)
  command.mockClear()
  drawImage.mockClear()
})

afterEach(() => {
  document.body.replaceChildren()
  setLanguage('en')
  vi.restoreAllMocks()
})

it('renders blacksmith and thieves guild town services and paints previews', async () => {
  const { root, source, services, forge } = openTown()

  services.update({ mode: 'town' })

  expect(screen.queryByRole('region', { name: FORGE_NAME })).toBeNull()
  expect(services.paint(source)).toBe(false)

  forge()

  const picture = screen.getByRole('img', { name: 'Ballista & <Bolt>' })

  Object.defineProperty(picture, 'getContext', { value: getContext })
  clock.mockReturnValue(TOO_EARLY)

  expect(services.paint(source)).toBe(true)
  expect(drawImage).not.toHaveBeenCalled()

  clock.mockReturnValue(REDRAWN)

  expect(services.paint(source)).toBe(true)
  expect(drawImage).toHaveBeenCalledExactlyOnceWith(
    source,
    ...[20, 40, 200, 160],
    ...[0, 0, 640, 480],
  )

  await press('Buy Ballista & <Bolt>')

  expect(command).toHaveBeenLastCalledWith(orderCodes.confirm)

  await press('Close')

  expect(command).toHaveBeenLastCalledWith(orderCodes.cancel)

  services.update({
    mode: 'dialog',
    dialogKind: 'thieves-guild',
    thievesGuild: { rows: [{ label: 'Towns', ranks: { 0: 1 } }] },
  })

  const guild = screen.getByRole('region', { name: 'Thieves’ Guild' })

  expect(screen.queryByRole('region', { name: FORGE_NAME })).toBeNull()
  expect(root.hasAttribute('data-town-service')).toBe(true)
  expect(services.paint(source)).toBe(true)

  await press('Close')

  expect(command).toHaveBeenLastCalledWith(orderCodes.confirm)

  forge()

  expect(guild.isConnected).toBe(false)
  expect(screen.getByRole('region', { name: FORGE_NAME })).toBeTruthy()
})

it('keeps the picture until the engine describes where it is', async () => {
  const { source, services, forge } = openTown()

  forge()

  const picture = screen.getByRole('img', { name: 'Ballista & <Bolt>' })

  Object.defineProperty(picture, 'getContext', { value: getContext })
  forge({ preview: { x: 0, y: 0, w: 0, h: 0 }, cost: 750 })
  clock.mockReturnValue(REDRAWN)

  expect(await screen.findByText('750')).toBeTruthy()
  expect(services.paint(source)).toBe(true)
  expect(drawImage).not.toHaveBeenCalled()
})

it('ignores a repeated state and shows an empty forge before its first state', async () => {
  const { services, forge } = openTown()

  services.update({ mode: 'dialog', dialogKind: 'blacksmith' })

  expect(
    screen.getByRole('button', { name: 'Buy war machine' }),
  ).toHaveProperty('disabled', true)

  forge()
  clock.mockClear()
  forge()

  expect(clock).not.toHaveBeenCalled()
  expect(
    await screen.findByRole('button', { name: 'Buy Ballista & <Bolt>' }),
  ).toBeTruthy()
})

it('reports an unexpected state and keeps the last valid price', async () => {
  const report = vi.fn()
  const { services, forge } = openTown()

  vi.stubGlobal('reportError', report)
  forge()
  services.update({
    mode: 'dialog',
    dialogKind: 'blacksmith',
    blacksmith: { ...BALLISTA, cost: 'free' },
  })

  await waitFor(() => expect(report).toHaveBeenCalledOnce())

  expect(screen.getByText('2,500')).toBeTruthy()

  vi.unstubAllGlobals()
})

it('releases the service commands on exit and restores the current service on return', async () => {
  const { root, source, services, forge } = openTown()

  forge()

  const purchase = screen.getByRole('button', { name: 'Buy Ballista & <Bolt>' })

  services.update({ mode: 'town' })

  expect(screen.queryByRole('region', { name: FORGE_NAME })).toBeNull()
  expect(root.hasAttribute('data-town-service')).toBe(false)
  expect(purchase.isConnected).toBe(false)

  await setupUser().click(purchase)

  expect(command).not.toHaveBeenCalled()
  expect(services.paint(source)).toBe(false)

  forge()
  await press('Buy Ballista & <Bolt>')

  expect(command).toHaveBeenCalledExactlyOnceWith(orderCodes.confirm)
})

it.each<readonly [Language, string, string]>([
  ['fr', 'PV de base', 'Soins par action'],
  ['en', 'Base HP', 'Healing per action'],
])(
  'compares the current and next native machine stats in %s',
  (language, health, healing) => {
    setLanguage(language)

    const { forge } = openTown()

    forge({
      upgrade: {
        level: 2,
        remaining: 3,
        qualified: true,
        currentStats: { baseHealth: 150, healing: 160 },
        nextStats: { baseHealth: 175, healing: 180 },
      },
    })

    const panel = screen.getByRole('region', { name: FORGE_NAME })
    const names = within(panel).getAllByRole('term')
    const values = within(panel).getAllByRole('definition')

    expect(names.map((name) => name.textContent)).toEqual([health, healing])
    expect(values.map((value) => value.textContent)).toEqual([
      '150 → 175',
      '160 → 180',
    ])
  },
)

it.each([
  [0, true, 'La forge a atteint sa limite quotidienne.'],
  [1, false, 'Héros de niveau 4 requis.'],
  [1, true, 'Or insuffisant.'],
])(
  'explains why a machine upgrade is blocked in French (%s, %s)',
  async (remaining, qualified, message) => {
    setLanguage('fr')

    const { forge } = openTown()

    forge({ canBuy: false, upgrade: { level: 4, remaining, qualified } })

    const purchase = screen.getByRole('button', { name: 'Passer au niveau 4' })

    expect(screen.getByRole('status').textContent).toBe(message)
    expect(screen.getByText(/^Niveau actuel 3 ·/u)).toBeTruthy()

    await setupUser().click(purchase)

    expect(command).not.toHaveBeenCalled()
  },
)

it.each<readonly [Language, string, string, string]>([
  ['fr', 'Acheter un exemplaire', 'En stock · 2', 'Or insuffisant.'],
  ['en', 'Buy one unit', 'In stock · 2', 'Not enough gold.'],
])(
  'shows stock and supports buying an extra machine in %s',
  async (language, purchase, stock, refusal) => {
    setLanguage(language)

    const { forge } = openTown()

    forge({ fleet: FLEET })

    expect(screen.getByText(stock)).toBeTruthy()

    await press(purchase)

    expect(command).toHaveBeenLastCalledWith(orderCodes.confirm)

    forge({ canBuy: false, fleet: { ...FLEET, canBuy: false } })

    expect((await screen.findByRole('status')).textContent).toBe(refusal)

    forge({
      fleet: FLEET,
      upgrade: { level: 2, remaining: 1, qualified: true },
    })
    await setupUser().click(
      await screen.findByRole('button', { name: new RegExp(`^${purchase} ·`) }),
    )

    expect(command).toHaveBeenLastCalledWith(orderCodes.buyMachineFleet)
  },
)
