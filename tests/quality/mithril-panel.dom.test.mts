import { screen, waitFor, within } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { setLanguage } from '../../generated/web/i18n.mjs'
import { createMithrilEnhancements } from '../../generated/web/mithril-enhancements.mjs'
import type { MithrilOffer } from '../../src/browser/engine/mithril-schema.mts'
import type {
  MithrilEnhancements,
  MithrilFrame,
  MithrilServices,
} from '../../src/browser/mithril-enhancements.mts'
import type * as Interface from '../../src/browser/ui/mui-runtime.mjs'

const noteServices = vi.hoisted(() =>
  vi.fn<(services: MithrilServices) => void>(),
)

vi.mock('../../web/ui/mui-runtime.mjs', async (importOriginal) => {
  const original = await importOriginal<typeof Interface>()

  function showMithril(host: Element, services: MithrilServices): void {
    noteServices(services)
    original.showMithril(host, services)
  }

  return { ...original, showMithril }
})

const BUY_ORDER = 1200
const SHOW_ORDER = 1201

const goldMine: MithrilOffer = {
  id: 1,
  name: 'Gold Mine',
  kind: 0,
  choice: 0,
  cost: 1,
  available: true,
  active: false,
  protection: false,
  days: 0,
  x: 4,
  y: 5,
}
const monolith: MithrilOffer = {
  ...goldMine,
  id: 6,
  kind: 6,
  name: 'Monolith',
}
const castle: MithrilOffer = { ...goldMine, id: 9, kind: 8, name: 'Castle' }

const PRICE_LIST = {
  total: 'You have 12 Mithril',
  title: 'Price table',
  help: 'Prices depend on the site.',
  prices: ['Mine: 1'],
}

const user = userEvent.setup()
const offers = [goldMine, monolith, castle, { ...castle, choice: 2, cost: 4 }]

function mithrilFrame(revision: number): MithrilFrame {
  return {
    mode: 'map',
    turn: true,
    mithrilEnabled: true,
    mithril: { revision, amount: 12, offers },
  }
}

interface OpenPanel {
  readonly mithril: MithrilEnhancements
  readonly command: ReturnType<typeof vi.fn>
}

function createMap(): OpenPanel {
  const root = document.createElement('div')
  const tools = document.createElement('div')
  const command = vi.fn()

  tools.className = 'scene-tools'
  root.append(tools)
  document.body.append(root)

  return { mithril: createMithrilEnhancements({ root, command }), command }
}

async function openPanel(): Promise<OpenPanel> {
  const opened = createMap()

  opened.mithril.update(mithrilFrame(1))
  await user.click(screen.getByRole('button', { name: 'Mithril' }))
  opened.mithril.update(mithrilFrame(1))

  return opened
}

async function enhance(site: string): Promise<void> {
  const article = screen
    .getAllByRole('article')
    .find((entry) => within(entry).queryByRole('heading', { name: site }))

  if (!article) {
    throw new Error(`No site is named ${site}`)
  }

  await user.click(within(article).getByRole('button', { name: /^Enhance/u }))
}

beforeEach(() => {
  setLanguage('en')
})

afterEach(() => {
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

it('opens the sites from the map and closes them', async () => {
  const { mithril, command } = createMap()

  mithril.update({ ...mithrilFrame(1), mithril: undefined })

  expect(mithril.active).toBe(false)

  await user.click(screen.getByRole('button', { name: 'Mithril' }))
  mithril.update({ ...mithrilFrame(1), mithril: undefined })

  expect(mithril.active).toBe(true)
  expect(command).toHaveBeenLastCalledWith(SHOW_ORDER, 1)
  expect(screen.queryByRole('dialog')).toBeNull()

  mithril.update(mithrilFrame(1))
  await user.click(await screen.findByRole('button', { name: 'Close' }))

  expect(mithril.active).toBe(false)
  expect(command).toHaveBeenLastCalledWith(SHOW_ORDER, 0)
  expect(screen.queryByRole('heading', { name: 'Mithril' })).toBeNull()
})

it('sends one purchase and unlocks the sites once the engine answers', async () => {
  const { mithril, command } = await openPanel()

  await enhance('Gold Mine (4, 5)')
  await enhance('Monolith (4, 5)')

  expect(command.mock.calls.filter(([code]) => code === BUY_ORDER)).toEqual([
    [BUY_ORDER, 1, 0, 1],
  ])

  mithril.update(mithrilFrame(2))
  await waitFor(() => enhance('Monolith (4, 5)'))

  expect(command).toHaveBeenLastCalledWith(BUY_ORDER, 6, 0, 2)

  mithril.update(mithrilFrame(3))

  expect(mithril.active).toBe(false)
})

it('buys the terrain chosen for a town', async () => {
  const { command } = await openPanel()

  await user.click(screen.getByRole('combobox', { name: 'Siege terrain' }))
  await user.click(
    await screen.findByRole('option', { name: 'Evil Fog · 4 Mithril' }),
  )
  await enhance('Castle (4, 5)')

  expect(command).toHaveBeenLastCalledWith(BUY_ORDER, 9, 2, 1)
})

it('leaves the map with its button and its panel', async () => {
  const { mithril } = await openPanel()

  mithril.update({ ...mithrilFrame(1), mode: 'town' })

  expect(mithril.active).toBe(false)
  expect(screen.queryByRole('button', { name: 'Mithril' })).toBeNull()

  mithril.update({ mode: 'map', mithrilDisplayEnabled: true })

  expect(screen.getByRole('button', { name: 'Mithril' })).toBeTruthy()
})

it('keeps the last sites when the engine sends an unreadable answer', async () => {
  const report = vi.fn()

  vi.stubGlobal('reportError', report)

  const { mithril } = await openPanel()

  mithril.update({
    ...mithrilFrame(1),
    mithril: { revision: 'two', amount: 1 },
  })

  expect(screen.getAllByRole('article')).toHaveLength(3)
  expect(report).toHaveBeenCalledOnce()
})

it('shows the prices when the player asks for them', async () => {
  const { mithril } = createMap()
  const frame = mithrilFrame(1)

  mithril.update(frame)
  await user.click(screen.getByRole('button', { name: 'Mithril' }))
  mithril.update({
    ...frame,
    mithril: { revision: 1, amount: 12, information: PRICE_LIST, offers },
  })
  await user.click(screen.getByRole('button', { name: 'Price table' }))

  expect(screen.getByText('Mine: 1')).toBeTruthy()
})

it('waits for the engine while it repeats the same revision', async () => {
  const { mithril } = await openPanel()

  await enhance('Gold Mine (4, 5)')
  mithril.update(mithrilFrame(1))
  mithril.update({
    ...mithrilFrame(1),
    mithril: { revision: 1, amount: 11, offers },
  })

  expect(await screen.findByText('11 Mithril')).toBeTruthy()
  expect(mithril.active).toBe(true)
})

it('forgets a panel that was asked for but never shown', async () => {
  const { mithril, command } = createMap()

  mithril.update({ mode: 'map', mithrilEnabled: true })
  await user.click(screen.getByRole('button', { name: 'Mithril' }))
  mithril.update({ mode: 'town' })

  expect(mithril.active).toBe(false)
  expect(command).toHaveBeenLastCalledWith(SHOW_ORDER, 0)
})

it('ignores a purchase asked while another one waits for the engine', async () => {
  const { command } = await openPanel()
  const [services] = noteServices.mock.lastCall ?? []

  services?.actions.purchase(goldMine)
  services?.actions.purchase(monolith)

  const purchases = command.mock.calls.filter(([code]) => code === BUY_ORDER)

  expect(purchases).toEqual([[BUY_ORDER, 1, 0, 1]])
})
