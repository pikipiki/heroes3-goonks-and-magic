import { it, expect, vi, afterEach } from 'vitest'
import { screen, userEvent } from 'storybook/test'

vi.hoisted(() => {
  if (
    typeof HTMLImageElement !== 'undefined' &&
    !HTMLImageElement.prototype.decode
  ) {
    HTMLImageElement.prototype.decode = () => Promise.resolve()
  }
})

import { createThievesGuildView } from '../../web/thieves-guild-view.mjs'
import { localeSession } from '../../web/locale-state.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'
import {
  chooseOption,
  editUnrelatedField,
  materialField,
} from './mobile-user-fixtures.mjs'

const defaultLanguage = localeSession.language

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  installScreenComponents().dispose()
  localeSession.language = defaultLanguage
  document.body.innerHTML = ''
})

const guildPlayers = [
  {
    color: 0,
    hero: 'Orrin',
    heroPortrait: 4,
    creatureId: 2,
    creature: 'Angel',
    personality: 'Warrior',
    primarySkills: [8, 6, 4, 3],
  },
  {
    color: 1,
    hero: '',
    creature: '',
    personality: 'CustomAI',
    primarySkills: [2],
  },
  {
    color: 99,
    personality: '',
  },
]

const guildRows = [
  { label: 'Towns', ranks: { 0: 1, 1: 2 } },
  { label: 'Heroes', ranks: { 0: 2, 1: 1 } },
  { label: 'Gold', ranks: { 0: 1, 1: 3 } },
  { label: 'Custom Metric', ranks: { 0: 1 } },
]

const openView = (name) => userEvent.click(screen.getByRole('tab', { name }))
const inspected = () => materialField('Royaume à consulter')
const compared = () => materialField('Comparer avec')

function mountGuild() {
  const observed = []
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe(element) {
        observed.push(element)
      }
      disconnect() {}
    },
  )
  const radarShown = () =>
    observed.some(
      (host) => host.isConnected && host.hasAttribute('data-guild-radar'),
    )
  const panel = document.createElement('section')
  panel.dataset.kind = 'thieves-guild'
  document.body.append(panel)
  return { guild: createThievesGuildView(panel), panel, radarShown }
}

it('renders thieves guild rankings, profiles, tabs and radar', async () => {
  const { guild, radarShown } = mountGuild()
  localeSession.language = 'en'
  guild.update(null)
  await userEvent.click(screen.getByText('Details'))
  expect(screen.getByText('No intelligence available.')).toBeTruthy()
  guild.update({ players: guildPlayers, rows: guildRows })
  expect(screen.getByText(/Warrior/)).toBeTruthy()
  await openView('Radar')

  localeSession.language = 'fr'
  guild.update({
    players: guildPlayers,
    rows: guildRows,
    primaryIcons: [1, 2, 3, 4],
  })
  expect(radarShown()).toBe(true)
  await openView('Détails')
  expect(radarShown()).toBe(false)
  await chooseOption(await inspected(), 'Royaume')
  await chooseOption(await inspected(), 'Bleu')
  expect(screen.getByText(/CustomAI/u)).toBeTruthy()
})

it('keeps the portrait of a hero whose creature has no name', async () => {
  const { guild } = mountGuild()
  localeSession.language = 'en'
  const unnamed = { color: 0, hero: 'Orrin', creatureId: 2 }
  guild.update({ players: [unnamed], rows: [] })
  await userEvent.click(screen.getByText('Details'))
  expect(screen.getAllByText(/Orrin/u).length).toBeGreaterThan(0)
  expect(screen.queryByText(/undefined/u)).toBeNull()
})

it('compares two kingdoms and drops a comparison with itself', async () => {
  const { guild, panel } = mountGuild()
  localeSession.language = 'fr'
  guild.update({ players: guildPlayers, rows: guildRows })
  await openView('Détails')
  await chooseOption(await inspected(), 'Bleu')
  await openView('Radar')
  await chooseOption(await compared(), 'Rouge')
  expect(screen.getByRole('status').textContent).toContain(
    '3 classements connus',
  )
  guild.update({ players: guildPlayers, rows: guildRows })
  guild.update({ players: [guildPlayers[0], guildPlayers[2]], rows: guildRows })
  await chooseOption(await compared(), 'Royaume')
  await chooseOption(await inspected(), 'Royaume')
  expect((await compared()).textContent).toBe('Sans comparaison')
  await chooseOption(await compared(), 'Rouge')
  await openView('Détails')
  await chooseOption(await inspected(), 'Rouge')
  await openView('Radar')
  expect((await compared()).textContent).toBe('Sans comparaison')
  await editUnrelatedField(userEvent, panel)
})

it('ignores tabs of another service and asks for three known rankings', async () => {
  const { guild, panel, radarShown } = mountGuild()
  localeSession.language = 'fr'
  guild.update({ players: guildPlayers, rows: guildRows })
  await openView('Radar')
  panel.dataset.kind = 'other'
  await openView('Tableau')
  expect(screen.queryByRole('table')).toBeNull()
  panel.dataset.kind = 'thieves-guild'
  localeSession.language = 'en'
  guild.update({
    players: guildPlayers,
    rows: [{ label: undefined, ranks: {} }],
  })
  expect(screen.getByRole('status').textContent).toContain(
    'at least 3 known rankings',
  )
  await chooseOption(await materialField('Compare with'), 'Blue')
  await chooseOption(await materialField('Compare with'), 'No comparison')
  expect(radarShown()).toBe(false)
})

it('formats radar chart values in English and French for thieves guild', async () => {
  const capturedModels = []
  vi.resetModules()
  vi.doMock('../../web/ui/material-components.mjs', async () => {
    const actual = await vi.importActual('../../web/ui/material-components.mjs')
    return {
      ...actual,
      useRadarChart: (host, model) => {
        capturedModels.push(model)
        return vi.fn()
      },
    }
  })
  const { createThievesGuildView: createMockedGuild } =
    await import('../../web/thieves-guild-view.mjs')
  const panel = document.createElement('section')
  panel.dataset.kind = 'thieves-guild'
  document.body.append(panel)
  const guild = createMockedGuild(panel)
  localeSession.language = 'en'
  guild.update({ players: guildPlayers, rows: guildRows })
  await openView('Radar')
  expect(capturedModels[0].series[0].valueFormatter(2)).toBe('Rank 2')

  localeSession.language = 'fr'
  guild.update({ players: guildPlayers, rows: guildRows })
  expect(capturedModels.at(-1).series[0].valueFormatter(2)).toBe('Rang 2')
  vi.doUnmock('../../web/ui/material-components.mjs')
})
