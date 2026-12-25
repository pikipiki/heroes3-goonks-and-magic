import { screen, waitFor, within } from 'storybook/test'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { orderCodes } from '../../generated/web/engine/order-codes.mjs'
import { setLanguage } from '../../generated/web/i18n.mjs'
import { createMageGuild } from '../../generated/web/mage-guild.mjs'
import { failImage } from './browser-signal-fixtures.mjs'
import {
  chooseOption,
  materialField,
  readOptions,
  setupUser,
} from './mobile-user-fixtures.mjs'
import type { MageGuildState } from '../../src/browser/engine/mage-guild-schema.mts'
import type { MageGuildScreen } from '../../src/browser/mage-guild.mts'

const ARROW = {
  id: 15,
  name: 'Magic <Arrow>',
  level: 1,
  description: 'Deals {magic} damage',
  x: 1,
  y: 2,
}

const BLESS = { id: 41, name: 'Bless', level: 1, description: '', x: 3, y: 4 }

const FIREBALL = {
  id: 21,
  name: 'Fireball',
  level: 3,
  description: 'Burns',
  x: 5,
  y: 6,
}

const LIBRARY: MageGuildState = {
  town: 4,
  faction: 'goonk:goonk',
  canResearch: false,
  levels: 3,
  built: 2,
  spells: [ARROW, BLESS, FIREBALL],
}

const PRESS = 1
const GUILD_NAME = /^(?:Mage Guild|Tour de magie)$/u
const command = vi.fn()
const pointer = vi.fn()
const resetView = vi.fn()

interface OpenedGuild {
  readonly root: HTMLElement
  readonly guild: MageGuildScreen
  readonly show: (extra?: Partial<MageGuildState>) => void
}

function findPicture(path: string): string {
  return path.endsWith('mageGuild2.png') ? 'guild-2.png' : ''
}

function openGuild(): OpenedGuild {
  const root = document.createElement('main')
  const playArea = document.createElement('div')
  const scene = document.createElement('canvas')

  playArea.className = 'mobile-play'
  scene.id = 'mobile-scene'
  scene.setAttribute('aria-label', 'Scene')
  root.append(playArea, scene)
  document.body.replaceChildren(root)

  const guild = createMageGuild({
    root,
    command,
    pointer,
    resetView,
    asset: findPicture,
  })

  function show(extra: Partial<MageGuildState> = {}): void {
    guild.update({ mode: 'mage-guild', mageGuild: { ...LIBRARY, ...extra } })
  }

  show()

  return { root, guild, show }
}

function expectNoGuild(): Promise<void> {
  return waitFor(() =>
    expect(screen.queryByRole('region', { name: GUILD_NAME })).toBeNull(),
  )
}

async function press(name: string): Promise<void> {
  await setupUser().click(screen.getByRole('button', { name }))
}

function levelField(): Promise<HTMLElement> {
  return materialField(/^(?:Spell level|Niveau de magie)$/u)
}

async function chooseLevel(name: string): Promise<void> {
  await chooseOption(await levelField(), name)
}

beforeEach(() => {
  setLanguage('en')
})

afterEach(() => {
  document.body.replaceChildren()
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

it('shows the spells of each guild level and inspects them', async () => {
  const { root, guild, show } = openGuild()
  const panel = await screen.findByRole('region', { name: GUILD_NAME })
  const [titleArt] = within(within(panel).getByRole('banner')).getAllByAltText(
    '',
  )

  expect(guild.active).toBe(true)
  expect(root.dataset['mageGuildView']).toBe('mobile')
  expect(titleArt?.getAttribute('src')).toBe('guild-2.png')
  expect(await readOptions(await levelField())).toEqual([
    'Level 1',
    'Level 2',
    'Level 3',
  ])
  expect(screen.getByRole('heading', { name: 'Magic <Arrow>' })).toBeTruthy()
  expect(screen.getByText('Deals magic damage')).toBeTruthy()
  expect(screen.queryByRole('button', { name: 'View spell' })).toBeNull()

  await press('Bless')
  await press('View spell')

  expect(pointer).toHaveBeenCalledExactlyOnceWith(BLESS, PRESS)

  await chooseLevel('Level 2')

  expect(await screen.findByText('No spells at this level.')).toBeTruthy()

  await chooseLevel('Level 3')

  expect(await screen.findByRole('heading', { name: 'Fireball' })).toBeTruthy()

  show({ levels: 2, built: 1 })

  expect(
    await screen.findByRole('heading', { name: 'Magic <Arrow>' }),
  ).toBeTruthy()

  await press('Close')

  expect(command).toHaveBeenCalledExactlyOnceWith(orderCodes.cancel)
})

it('keeps the chosen level and spell while another window covers the guild', async () => {
  const { guild, show } = openGuild()

  await chooseLevel('Level 3')
  guild.update({ mode: 'dialog' })
  await expectNoGuild()

  expect(guild.active).toBe(false)

  show()

  expect(await screen.findByRole('heading', { name: 'Fireball' })).toBeTruthy()

  show({ town: 5 })

  expect(
    await screen.findByRole('heading', { name: 'Magic <Arrow>' }),
  ).toBeTruthy()
})

it('researches, opens all spells and explains unavailable levels in French', async () => {
  const allSpells = { x: 9, y: 9 }
  const { show } = openGuild()

  setLanguage('fr')
  show({ canResearch: true, levels: 5, built: 1, faction: 'core:castle' })
  await screen.findByRole('region', { name: 'Tour de magie' })
  await press('Rechercher')

  expect(pointer).toHaveBeenCalledExactlyOnceWith(ARROW, PRESS)

  await chooseLevel('Niveau 5')

  expect(
    await screen.findByText(
      'Construis ce niveau de la guilde pour découvrir ses sorts.',
    ),
  ).toBeTruthy()

  show({ levels: 0, built: 0, town: 7, spells: [] })

  expect(
    await screen.findByText('Cette faction ne peut pas construire ce niveau.'),
  ).toBeTruthy()

  show({ allSpells })
  await screen.findByRole('button', { name: 'Tous les sorts' })
  await press('Tous les sorts')

  expect(pointer).toHaveBeenLastCalledWith(allSpells, PRESS)

  setLanguage('en')

  expect(await screen.findByRole('button', { name: 'All spells' })).toBeTruthy()
})

it('switches to the classic native view and back', async () => {
  const { root, guild, show } = openGuild()
  const panel = await screen.findByRole('region', { name: GUILD_NAME })
  const scene = within(root).getByLabelText('Scene')

  await press('Classic view')

  expect(within(panel).getByLabelText('Scene')).toBe(scene)
  expect(guild.active).toBe(false)
  expect(root.dataset['mageGuildView']).toBe('classic')
  expect(resetView).toHaveBeenCalledOnce()
  expect(document.activeElement).toBe(
    screen.getByRole('button', { name: 'Mobile view' }),
  )

  await press('Mobile view')

  expect(scene.parentElement).toBe(root)
  expect(root.dataset['mageGuildView']).toBe('mobile')

  await press('Classic view')
  guild.update({ mode: 'map' })

  expect(scene.parentElement).toBe(root)
  expect(root.dataset['mageGuildView']).toBeUndefined()

  show()

  expect(guild.active).toBe(false)

  guild.update({ mode: 'town' })
  show()

  expect(guild.active).toBe(true)
})

it('removes the pictures that cannot be loaded', async () => {
  openGuild()

  const spell = await screen.findByRole('button', { name: 'Bless' })

  failImage(within(spell).getByAltText(''))

  await waitFor(() => expect(within(spell).queryByAltText('')).toBeNull())

  expect(spell.textContent).toBe('Bless')
})

it('keeps the last library when the engine sends something else', async () => {
  const report = vi.fn()
  const { guild } = openGuild()

  vi.stubGlobal('reportError', report)
  guild.update({ mode: 'mage-guild', mageGuild: { town: 'none' } })

  expect(report).toHaveBeenCalled()
  expect(
    await screen.findByRole('heading', { name: 'Magic <Arrow>' }),
  ).toBeTruthy()
})
