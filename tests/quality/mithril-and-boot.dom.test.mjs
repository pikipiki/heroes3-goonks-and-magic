import { it, expect, vi, afterEach } from 'vitest'
import { screen, userEvent, within } from 'storybook/test'
import {
  renderMithrilOffers,
  createMithrilEnhancements,
} from '../../web/mithril-enhancements.mjs'
import { localeSession } from '../../web/locale-state.mjs'
import './cloneable-event-fixtures.mjs'
import { editUnrelatedField } from './mobile-user-fixtures.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'

const defaultLanguage = localeSession.language

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  installScreenComponents().dispose()
  localeSession.language = defaultLanguage
  document.body.innerHTML = ''
})

const sampleMithrilData = {
  revision: 1,
  amount: 12,
  information: {
    total: '12 Mithril',
    title: 'Price table',
    help: 'Enhancement prices',
    prices: ['Mine: 1', 'Town: 3'],
  },
  offers: [
    {
      id: 1,
      kind: 0,
      name: 'Gold Mine & <1>',
      x: 4,
      y: 5,
      protection: true,
      dailyIncome: 1000,
      resource: 'Gold',
      incomePercent: 80,
      cost: 1,
      available: true,
      active: false,
    },
    {
      id: 2,
      kind: 1,
      name: 'Dwelling',
      x: 6,
      y: 7,
      upgrades: ['Halberdier', 'Templar'],
      current: 'Pikeman',
      cost: 2,
      active: true,
      days: 5,
    },
    {
      id: 3,
      kind: 99,
      name: 'Custom',
      x: 1,
      y: 2,
      description: 'Special',
      upgrade: 'One',
      dailyIncome: 500,
      resource: 'Gold',
      incomePercent: 100,
      active: true,
    },
    {
      id: 4,
      kind: 8,
      choice: 0,
      name: 'Castle',
      x: 8,
      y: 9,
      cost: 3,
      available: true,
    },
    {
      id: 4,
      kind: 8,
      choice: 2,
      name: 'Castle',
      x: 8,
      y: 9,
      cost: 4,
      available: true,
    },
    {
      id: 6,
      kind: 6,
      name: 'Monolith',
      x: 2,
      y: 3,
      cost: 1,
      available: true,
    },
  ],
}

it('renders mithril offers across locales', () => {
  localeSession.language = 'en'

  expect(renderMithrilOffers({})).toContain('0 Mithril')
  expect(
    renderMithrilOffers({
      offers: [
        { id: 9, kind: 99, name: undefined, x: 0, y: 0, cost: 1 },
        { id: 10, kind: 8, name: 'Town', x: 1, y: 1, cost: 2, available: true },
      ],
    }),
  ).toContain('Enhance')

  const enHtml = renderMithrilOffers(sampleMithrilData, {
    canAct: true,
    selectedTerrains: { 4: 0 },
  })

  expect(enHtml).toContain('Before income handicap')
  expect(enHtml).toContain('days remaining')
  expect(enHtml).toContain('Enhanced')

  localeSession.language = 'fr'

  expect(renderMithrilOffers({})).toContain('Aucun site')

  const frHtml = renderMithrilOffers(sampleMithrilData, {
    canAct: true,
    selectedTerrains: { 4: 2 },
  })

  expect(frHtml).toContain('Brouillard maléfique')
})

it('handles mithril panel open, prices, terrain selection, buying and closing', async () => {
  localeSession.language = 'fr'

  const root = document.createElement('div')
  const tools = document.createElement('div')

  tools.className = 'scene-tools'
  root.append(tools)
  document.body.append(root)

  const commands = []
  const mithril = createMithrilEnhancements({
    root,
    command: (...args) => commands.push(args),
  })

  mithril.update({
    mode: 'map',
    turn: true,
    mithrilEnabled: true,
    mithril: sampleMithrilData,
  })

  expect(mithril.active).toBe(false)

  const openBtn = screen.getByText('Mithril')

  await userEvent.click(openBtn)

  expect(mithril.active).toBe(true)

  mithril.update({
    mode: 'map',
    turn: true,
    mithrilEnabled: true,
    mithril: sampleMithrilData,
  })
  mithril.update({
    mode: 'map',
    turn: true,
    mithrilEnabled: true,
    mithril: sampleMithrilData,
  })

  const panel = screen.getByRole('dialog')
  const offers = within(panel)

  const pricesButton = () => offers.getByRole('button', { name: 'Price table' })

  const buy = (site) =>
    within(
      offers.getByRole('heading', { name: site }).closest('article'),
    ).getByRole('button', { name: /^Améliorer/u })

  expect(offers.queryByText('Mine: 1')).toBeNull()

  await userEvent.click(pricesButton())

  expect(offers.getByText('Mine: 1')).toBeTruthy()

  await userEvent.click(pricesButton())

  expect(offers.queryByText('Mine: 1')).toBeNull()

  await userEvent.click(
    offers.getByRole('combobox', { name: 'Terrain de siège' }),
  )
  await userEvent.click(
    await screen.findByRole('option', { name: /^Brouillard maléfique/u }),
  )

  expect(offers.getByRole('button', { name: /4 Mithril$/u })).toBeTruthy()

  await editUnrelatedField(userEvent.setup(), panel)

  await userEvent.click(buy(/Gold Mine/u))

  expect(commands.at(-1)).toEqual([1200, 1, 0, 1])

  mithril.update({
    mode: 'map',
    turn: true,
    mithrilEnabled: true,
    mithril: { ...sampleMithrilData, revision: 2 },
  })

  expect(mithril.active).toBe(true)

  await userEvent.click(buy(/Monolith/u))

  expect(commands.at(-1)).toEqual([1200, 6, 0, 2])

  await userEvent.click(offers.getByRole('heading', { level: 2 }))
  mithril.update({
    mode: 'map',
    turn: true,
    mithrilEnabled: true,
    mithril: { ...sampleMithrilData, revision: 3 },
  })

  expect(mithril.active).toBe(false)
})

it('handles mithril fallback display mode and town exit closure', async () => {
  localeSession.language = 'en'

  const root = document.createElement('div')
  const tools = document.createElement('div')

  tools.className = 'scene-tools'
  root.append(tools)
  document.body.append(root)

  const commands = []
  const mithril = createMithrilEnhancements({
    root,
    command: (...args) => commands.push(args),
  })

  mithril.update({ mode: 'map', turn: true, mithrilEnabled: true })

  const openBtn = screen.getByText('Mithril')

  await userEvent.click(openBtn)
  mithril.update({
    mode: 'map',
    turn: true,
    mithrilEnabled: true,
    mithril: {
      information: { total: '5' },
      offers: [
        { id: 77, kind: 1, name: 'Mine', x: 1, y: 1, cost: 1, available: true },
      ],
    },
  })

  const panel = screen.getByRole('dialog')
  const noRevBuy = within(panel).getByRole('button', { name: /^Enhance/u })

  noRevBuy.dataset.mithrilBuy = '999'
  await userEvent.click(noRevBuy)

  expect(commands.at(-1)).toEqual([1200, 999, 0, 0])

  mithril.update({
    mode: 'map',
    turn: true,
    mithrilDisplayEnabled: true,
    mithril: { information: { total: '5' } },
  })
  mithril.update({
    mode: 'map',
    turn: true,
    mithrilEnabled: true,
    mithril: { offers: [] },
  })
  await userEvent.click(within(panel).getByRole('button', { name: 'Close' }))

  expect(mithril.active).toBe(false)

  await userEvent.click(openBtn)
  mithril.update({
    mode: 'town',
    turn: true,
    mithrilEnabled: true,
    mithril: sampleMithrilData,
  })

  expect(mithril.active).toBe(false)
  expect(panel.isConnected).toBe(false)
  expect(openBtn.isConnected).toBe(false)
})

it('imports mithril-enhancements safely when document is unavailable', async () => {
  installScreenComponents().dispose()
  await Promise.resolve()
  vi.resetModules()
  vi.doMock('../../web/ui/material-components.mjs', () => ({
    createUIElement: vi.fn(),
    useScreenComponents: vi.fn(),
    renderMarkup: vi.fn(),
  }))
  vi.stubGlobal('document', undefined)

  const noDocMithril = await import('../../web/mithril-enhancements.mjs')

  expect(typeof noDocMithril.renderMithrilOffers).toBe('function')

  vi.doUnmock('../../web/ui/material-components.mjs')
})
