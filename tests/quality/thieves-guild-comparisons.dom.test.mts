import { screen, waitFor, within } from 'storybook/test'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { orderCodes } from '../../generated/web/engine/order-codes.mjs'
import { setLanguage } from '../../generated/web/i18n.mjs'
import { createThievesGuild } from '../../generated/web/thieves-guild-view.mjs'
import {
  chooseOption,
  materialField,
  setupUser,
} from './mobile-user-fixtures.mjs'
import type { ThievesGuildState } from '../../src/browser/engine/thieves-guild-schema.mts'
import type { ThievesGuildScreen } from '../../src/browser/thieves-guild-view.mts'

const CRIMSON = {
  color: 0,
  hero: 'Orrin',
  heroPortrait: 4,
  creatureId: 2,
  creature: 'Angel',
  personality: 'Warrior',
  primarySkills: [8, 6, 4, 3],
}

const BLUE = {
  color: 1,
  hero: '',
  creature: '',
  heroPortrait: 9,
  personality: 'CustomAI',
  primarySkills: [2],
}

const STRANGER = { color: 99, personality: '' }

const INTELLIGENCE: ThievesGuildState = {
  primaryIcons: [1, 2, 3, 4],
  players: [CRIMSON, BLUE, STRANGER],
  rows: [
    { label: 'Towns', ranks: { 0: 1, 1: 2 } },
    { label: 'Heroes', ranks: { 0: 2, 1: 1 } },
    { label: 'Gold', ranks: { 0: 1, 1: 3 } },
    { label: 'Custom Metric', ranks: { 0: 1 } },
  ],
}

const GUILD_TITLE = /^(?:Thieves’ Guild|Guilde des voleurs)$/u
const command = vi.fn()
const context = { clearRect: vi.fn(), drawImage: vi.fn() }
const watchedHosts = new Set<Element>()

class HostObserver {
  observe(host: Element): void {
    watchedHosts.add(host)
  }

  unobserve(host: Element): void {
    watchedHosts.delete(host)
  }

  disconnect(): void {
    watchedHosts.clear()
  }
}

interface OpenedGuild {
  readonly guild: ThievesGuildScreen
  readonly show: (intelligence?: unknown) => void
}

function openGuild(intelligence: unknown = INTELLIGENCE): OpenedGuild {
  const root = document.createElement('main')
  const playArea = document.createElement('div')

  playArea.className = 'mobile-play'
  root.append(playArea)
  document.body.replaceChildren(root)

  const guild = createThievesGuild({ root, command })

  function show(thievesGuild: unknown = INTELLIGENCE): void {
    guild.update({ mode: 'dialog', dialogKind: 'thieves-guild', thievesGuild })
  }

  show(intelligence)

  return { guild, show }
}

function getContext(): typeof context {
  return context
}

function showAtlas(): void {
  vi.stubGlobal('goonkHeroIconAtlas', document.createElement('canvas'))
}

function watchIcons(): void {
  for (const icon of screen.getAllByRole('img', { hidden: true })) {
    Object.defineProperty(icon, 'getContext', { value: getContext })
  }
}

function openView(name: string): Promise<void> {
  return setupUser().click(screen.getByRole('tab', { name }))
}

function radarShown(): boolean {
  return [...watchedHosts].some((host) =>
    host.matches('.guild-radar-chart:empty'),
  )
}

async function choose(field: string, option: string): Promise<void> {
  await chooseOption(await materialField(field), option)
}

beforeEach(() => {
  vi.stubGlobal('ResizeObserver', HostObserver)
  command.mockClear()
  context.drawImage.mockClear()
  watchedHosts.clear()
})

afterEach(() => {
  document.body.replaceChildren()
  vi.unstubAllGlobals()
  setLanguage('en')
})

it('renders thieves guild rankings, profiles, tabs and radar', async () => {
  const { show } = openGuild(null)

  await openView('Details')

  expect(screen.getByText('No intelligence available.')).toBeTruthy()

  show()

  expect(await screen.findByText(/Warrior/u)).toBeTruthy()

  setLanguage('fr')
  await openView('Radar')

  expect(radarShown()).toBe(true)

  await openView('Détails')

  expect(radarShown()).toBe(false)

  await choose('Royaume à consulter', 'Royaume')
  await choose('Royaume à consulter', 'Bleu')

  expect(screen.getByText(/CustomAI/u)).toBeTruthy()
})

it('compares two kingdoms and drops a comparison with itself', async () => {
  setLanguage('fr')

  const { show } = openGuild()

  await openView('Radar')
  await choose('Royaume à consulter', 'Bleu')
  await choose('Comparer avec', 'Rouge')

  expect(screen.getByRole('status').textContent).toContain(
    '3 classements connus',
  )

  show({ ...INTELLIGENCE, players: [CRIMSON, STRANGER] })
  await waitFor(async () =>
    expect((await materialField('Comparer avec')).textContent).toBe(
      'Sans comparaison',
    ),
  )
  await choose('Comparer avec', 'Royaume')
  await choose('Royaume à consulter', 'Royaume')

  expect((await materialField('Comparer avec')).textContent).toBe(
    'Sans comparaison',
  )

  await choose('Comparer avec', 'Royaume')

  expect((await materialField('Comparer avec')).textContent).toBe(
    'Sans comparaison',
  )

  await choose('Comparer avec', 'Rouge')
  await choose('Royaume à consulter', 'Royaume')

  expect((await materialField('Comparer avec')).textContent).toBe('Rouge')
})

it('keeps the chosen view on return and asks for three known rankings', async () => {
  const { guild, show } = openGuild()

  await openView('Radar')
  guild.update({ mode: 'town' })
  guild.update({ mode: 'dialog', dialogKind: 'blacksmith' })

  expect(screen.queryByRole('region')).toBeNull()

  show({ ...INTELLIGENCE, rows: [{ label: 'Towns' }] })

  expect(screen.getByRole('status').textContent).toContain(
    'at least 3 known rankings',
  )

  await choose('Compare with', 'Blue')
  await choose('Compare with', 'No comparison')

  expect(radarShown()).toBe(false)
})

it('keeps the same table while the intelligence does not change', () => {
  const { show } = openGuild()
  const table = screen.getByRole('table', { name: 'Kingdom rankings' })
  const city = within(table).getByRole('rowheader', { name: 'Towns' })

  show(structuredClone(INTELLIGENCE))

  expect(screen.getByRole('rowheader', { name: 'Towns' })).toBe(city)
})

it('keeps the last known intelligence after an unreadable state', () => {
  const reported = vi.fn()

  vi.stubGlobal('reportError', reported)

  const { show } = openGuild()

  show({ players: 'all' })

  expect(reported).toHaveBeenCalledOnce()
  expect(screen.getAllByRole('columnheader')).toHaveLength(4)
})

it('explains an opened radar without any known kingdom or ranking', async () => {
  setLanguage('fr')
  openGuild(null)
  await openView('Radar')

  expect(screen.getByRole('status').textContent).toBe(
    'Renseignements communs insuffisants : au moins 3 classements connus sont nécessaires.',
  )
  expect(screen.queryByRole('listitem')).toBeNull()
  expect(screen.queryByText('Aucun renseignement disponible.')).toBeNull()

  await openView('Détails')

  expect(screen.getByText('Aucun renseignement disponible.')).toBeTruthy()
})

it('closes the guild with the confirm order', async () => {
  const { guild } = openGuild()
  const panel = screen.getByRole('region', { name: GUILD_TITLE })

  await setupUser().click(within(panel).getByRole('button', { name: 'Close' }))

  expect(command).toHaveBeenCalledExactlyOnceWith(orderCodes.confirm)

  guild.update({ mode: 'town' })

  expect(panel.isConnected).toBe(false)
  expect(guild.paint()).toBe(false)
})

it('paints each icon once and again when the hero or the atlas changes', async () => {
  const { guild } = openGuild()

  await openView('Details')
  watchIcons()

  expect(guild.paint()).toBe(true)
  expect(context.drawImage).not.toHaveBeenCalled()

  showAtlas()
  guild.paint()
  guild.paint()

  expect(context.drawImage).toHaveBeenCalledTimes(5)

  await choose('Kingdom to inspect', 'Blue')
  context.drawImage.mockClear()
  guild.paint()

  expect(context.drawImage).toHaveBeenCalledExactlyOnceWith(
    globalThis.goonkHeroIconAtlas,
    48,
    48,
    48,
    48,
    0,
    0,
    48,
    48,
  )

  showAtlas()
  guild.paint()

  expect(context.drawImage).toHaveBeenCalledTimes(6)
})
