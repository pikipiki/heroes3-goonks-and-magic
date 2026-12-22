import { screen, userEvent, within } from 'storybook/test'
import { afterEach, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { localeSession } from '../../web/locale-state.mjs'
import {
  failImage,
  signalChange,
  signalWindow,
} from './browser-signal-fixtures.mjs'
import {
  chooseOption,
  materialField,
  readOptions,
} from './mobile-user-fixtures.mjs'

const viewport = vi.hoisted(() => ({ restore: vi.fn(), mount: vi.fn() }))
vi.mock('../../web/ui/native-viewport.mjs', () => ({
  createNativeViewport: () => viewport,
}))

const { createMageGuild } = await import('../../web/mage-guild.mjs')

afterEach(() => {
  vi.restoreAllMocks()
  localeSession.language = 'en'
  installScreenComponents().dispose()
  document.body.innerHTML = ''
})

const guildPanel = () =>
  screen.queryByRole('region', { name: /^(?:Mage Guild|Tour de magie)$/u })
const button = (name) => screen.getByRole('button', { name })
const press = (name) => userEvent.click(button(name))
const selectedSpell = () =>
  screen.getByRole('heading', { level: 4 }).textContent
const levelField = () => materialField(/^(?:Spell level|Niveau de magie)$/u)
const chooseLevel = async (name) => chooseOption(await levelField(), name)

function mountGuild() {
  const root = document.createElement('div')
  root.innerHTML =
    '<div class="mobile-play"></div><canvas id="mobile-scene"></canvas>'
  document.body.append(root)
  const command = vi.fn()
  const pointer = vi.fn()
  const resetView = vi.fn()
  const guild = createMageGuild({
    root,
    command,
    pointer,
    resetView,
    asset: (name) => (name.endsWith('mageGuild2.png') ? 'guild-2.png' : ''),
  })
  expect(guildPanel()).toBeNull()
  guild.update(guildState())
  return { root, command, pointer, resetView, guild, panel: guildPanel() }
}

const spells = [
  {
    id: 15,
    name: 'Magic <Arrow>',
    level: 1,
    description: 'Deals damage',
    x: 1,
    y: 2,
  },
  { id: 16, name: 'Bless', level: 1 },
  { id: 30, name: 'Fireball', level: 3, description: 'Burns' },
]
const guildState = (extra = {}) => ({
  mode: 'mage-guild',
  mageGuild: {
    town: 4,
    faction: 'goonk:goonk',
    levels: 3,
    built: 2,
    spells,
    ...extra,
  },
})

it('shows the spells of each guild level and inspects them', async () => {
  const view = mountGuild()
  view.guild.update({ mode: 'map' })
  expect(guildPanel()).toBeNull()
  view.guild.update(guildState())
  expect(view.guild.active).toBe(true)
  expect(view.root.dataset.mageGuildView).toBe('mobile')
  const [titleArt] = within(screen.getByRole('banner')).getAllByAltText('')
  expect(titleArt.getAttribute('src')).toBe('guild-2.png')
  expect(await readOptions(await levelField())).toEqual([
    'Level 1',
    'Level 2',
    'Level 3',
  ])
  expect(selectedSpell()).toBe('Magic <Arrow>')
  expect(screen.queryByRole('button', { name: 'View spell' })).toBeNull()
  await press('Bless')
  await press('View spell')
  expect(view.pointer).toHaveBeenCalledWith(spells[1], 1)
  await chooseLevel('Level 2')
  expect(screen.getByText('No spells at this level.')).toBeTruthy()
  await chooseLevel('Level 3')
  expect(selectedSpell()).toBe('Fireball')
  signalChange(screen.getByRole('heading', { level: 2 }))
  expect(selectedSpell()).toBe('Fireball')
  view.guild.update(guildState({ levels: 2, built: 1 }))
  expect(selectedSpell()).toBe('Magic <Arrow>')
  view.guild.update(guildState({ levels: 2, built: 1 }))
  await press('Close')
  expect(view.command).toHaveBeenCalledWith(0)
  const spellButton = button('Magic <Arrow>')
  const spellIcon = within(spellButton).getByAltText('')
  failImage(spellIcon)
  expect(spellIcon.isConnected).toBe(false)
  expect(within(spellButton).queryByAltText('')).toBeNull()
  expect(spellButton.textContent).toContain('Magic <Arrow>')
  const title = screen.getByRole('heading', { level: 2 })
  failImage(title)
  expect(title.isConnected).toBe(true)
})

it('researches, opens all spells and explains unavailable levels in French', async () => {
  localeSession.language = 'fr'
  const view = mountGuild()
  view.guild.update(
    guildState({
      canResearch: true,
      levels: 5,
      built: 1,
      faction: 'core:castle',
    }),
  )
  expect(button('Rechercher')).toBeTruthy()
  expect((await readOptions(await levelField()))[0]).toBe('Niveau 1')
  await chooseLevel('Niveau 5')
  expect(
    screen.getByText(
      'Construis ce niveau de la guilde pour découvrir ses sorts.',
    ),
  ).toBeTruthy()
  view.guild.update(
    guildState({
      levels: 4,
      built: 0,
      faction: 'core:unknown',
      spells: undefined,
    }),
  )
  expect(within(screen.getByRole('banner')).queryByAltText('')).toBeNull()
  await chooseLevel('Niveau 4')
  view.guild.update(
    guildState({ levels: 2, built: 0, faction: 'core:unknown', town: 4 }),
  )
  expect((await levelField()).textContent).toBe('Niveau 1')
  view.guild.update(guildState({ levels: 0, built: 0, town: 7, spells: [] }))
  expect(
    screen.getByText('Cette faction ne peut pas construire ce niveau.'),
  ).toBeTruthy()
  view.guild.update(
    guildState({ levels: 0, built: 0, town: 5, allSpells: { x: 9, y: 9 } }),
  )
  await press('Tous les sorts')
  expect(view.pointer).toHaveBeenCalledWith({ x: 9, y: 9 }, 1)
  localeSession.language = 'en'
  signalWindow('goonk-language')
  expect(button('All spells')).toBeTruthy()
  view.guild.update(
    guildState({
      levels: 2,
      built: 2,
      town: 6,
      spells: [{ id: 15, name: 'Arrow', level: 1 }],
    }),
  )
  await chooseLevel('Level 2')
  view.guild.update(
    guildState({
      levels: 1,
      built: 2,
      town: 6,
      spells: [{ id: 15, name: 'Arrow', level: 1 }],
    }),
  )
  expect((await levelField()).textContent).toBe('Level 1')
  view.guild.update(
    guildState({
      levels: 3,
      built: 2,
      town: 6,
      spells: [{ id: 99, name: 'Gone', level: 1 }],
    }),
  )
  button('View spell').dataset.guildInspect = '15'
  await press('View spell')
  expect(view.pointer).toHaveBeenCalledOnce()
})

it('switches to the classic native view and back', async () => {
  const view = mountGuild()
  signalWindow('goonk-language')
  view.guild.update(guildState())
  await press('Classic view')
  expect(view.guild.active).toBe(false)
  expect(view.root.dataset.mageGuildView).toBe('classic')
  expect(view.resetView).toHaveBeenCalledOnce()
  expect(viewport.mount).toHaveBeenCalledWith(view.panel)
  await press('Mobile view')
  expect(view.root.dataset.mageGuildView).toBe('mobile')
  await press('Classic view')
  view.guild.update(guildState())
  expect(viewport.mount).toHaveBeenCalledTimes(3)
  view.guild.update({ mode: 'map' })
  expect(guildPanel()).toBeNull()
  expect(view.root.dataset.mageGuildView).toBeUndefined()
  view.guild.update(guildState())
  expect(view.guild.active).toBe(false)
  view.guild.update({ mode: 'town' })
  view.guild.update(guildState())
  expect(view.guild.active).toBe(true)
  const removedClose = button('Close')
  view.guild.update({ mode: 'town' })
  await userEvent.click(removedClose)
  expect(view.command).not.toHaveBeenCalled()
  const disabled = document.createElement('button')
  disabled.disabled = true
  view.panel.append(disabled)
  view.guild.update(guildState({ town: 9 }))
  await userEvent.click(disabled)
  await userEvent.click(screen.getByRole('heading', { level: 2 }))
  expect(view.command).not.toHaveBeenCalled()
})
