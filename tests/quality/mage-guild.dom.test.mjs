import { afterEach, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { localeSession } from '../../web/locale-state.mjs'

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
  expect(root.querySelector('.mobile-mage-guild')).toBeNull()
  guild.update(guildState())
  const panel = root.querySelector('.mobile-mage-guild')
  const click = (selector) => panel.querySelector(selector).click()
  const level = (value) => {
    const select = panel.querySelector('[data-guild-level-select]')
    select.value = String(value)
    select.dispatchEvent(new Event('change', { bubbles: true }))
  }
  return { root, command, pointer, resetView, guild, panel, click, level }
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

it('shows the spells of each guild level and inspects them', () => {
  const view = mountGuild()
  view.guild.update({ mode: 'map' })
  expect(view.root.querySelector('.mobile-mage-guild')).toBeNull()
  view.guild.update(guildState())
  expect(view.guild.active).toBe(true)
  expect(view.root.dataset.mageGuildView).toBe('mobile')
  expect(
    view.panel.querySelector('.mage-guild-title-art').getAttribute('src'),
  ).toBe('guild-2.png')
  expect(view.panel.querySelectorAll('option')).toHaveLength(3)
  expect(view.panel.querySelector('.mage-guild-detail h4').textContent).toBe(
    'Magic <Arrow>',
  )
  expect(view.panel.querySelector('[data-guild-inspect]')).toBeNull()
  view.click('[data-guild-spell="16"]')
  expect(
    view.panel.querySelector('[data-guild-inspect]').textContent.trim(),
  ).toBe('View spell')
  view.click('[data-guild-inspect]')
  expect(view.pointer).toHaveBeenCalledWith(spells[1], 1)
  view.level(2)
  expect(view.panel.querySelector('.mage-guild-empty').textContent).toBe(
    'No spells at this level.',
  )
  view.level(3)
  expect(view.panel.querySelector('.mage-guild-detail h4').textContent).toBe(
    'Fireball',
  )
  view.panel
    .querySelector('h2')
    .dispatchEvent(new Event('change', { bubbles: true }))
  view.guild.update(guildState({ levels: 2, built: 1 }))
  expect(view.panel.querySelector('.mage-guild-detail h4').textContent).toBe(
    'Magic <Arrow>',
  )
  view.guild.update(guildState({ levels: 2, built: 1 }))
  view.click('[data-guild-close]')
  expect(view.command).toHaveBeenCalledWith(0)
  const spellButton = view.panel.querySelector('[data-guild-spell]')
  const spellIcon = spellButton.querySelector('img')
  spellIcon.dispatchEvent(new Event('error'))
  expect(spellIcon.isConnected).toBe(false)
  expect(spellButton.querySelector('img')).toBeNull()
  expect(spellButton.textContent).toContain('Magic <Arrow>')
  view.panel.querySelector('h2').dispatchEvent(new Event('error'))
})

it('researches, opens all spells and explains unavailable levels in French', () => {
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
  expect(
    view.panel.querySelector('[data-guild-inspect]').textContent.trim(),
  ).toBe('Rechercher')
  expect(view.panel.querySelector('option').textContent).toBe('Niveau 1')
  view.level(5)
  expect(view.panel.querySelector('.mage-guild-empty').textContent).toBe(
    'Construis ce niveau de la guilde pour découvrir ses sorts.',
  )
  view.guild.update(
    guildState({
      levels: 4,
      built: 0,
      faction: 'core:unknown',
      spells: undefined,
    }),
  )
  expect(view.panel.querySelector('.mage-guild-title-art')).toBeNull()
  view.level(4)
  view.guild.update(
    guildState({ levels: 2, built: 0, faction: 'core:unknown', town: 4 }),
  )
  expect(view.panel.querySelector('[data-guild-level-select]').value).toBe('1')
  view.guild.update(guildState({ levels: 0, built: 0, town: 7, spells: [] }))
  expect(view.panel.querySelector('.mage-guild-empty').textContent).toBe(
    'Cette faction ne peut pas construire ce niveau.',
  )
  view.guild.update(
    guildState({ levels: 0, built: 0, town: 5, allSpells: { x: 9, y: 9 } }),
  )
  expect(view.panel.querySelector('[data-guild-all]').textContent).toBe(
    'Tous les sorts',
  )
  view.click('[data-guild-all]')
  expect(view.pointer).toHaveBeenCalledWith({ x: 9, y: 9 }, 1)
  localeSession.language = 'en'
  window.dispatchEvent(new Event('goonk-language'))
  expect(view.panel.querySelector('[data-guild-all]').textContent).toBe(
    'All spells',
  )
  view.guild.update(
    guildState({
      levels: 2,
      built: 2,
      town: 6,
      spells: [{ id: 15, name: 'Arrow', level: 1 }],
    }),
  )
  view.level(2)
  view.guild.update(
    guildState({
      levels: 1,
      built: 2,
      town: 6,
      spells: [{ id: 15, name: 'Arrow', level: 1 }],
    }),
  )
  expect(view.panel.querySelector('[data-guild-level-select]').value).toBe('1')
  view.guild.update(
    guildState({
      levels: 3,
      built: 2,
      town: 6,
      spells: [{ id: 99, name: 'Gone', level: 1 }],
    }),
  )
  view.panel.querySelector('[data-guild-inspect]').dataset.guildInspect = '15'
  view.click('[data-guild-inspect]')
  expect(view.pointer).toHaveBeenCalledOnce()
})

it('switches to the classic native view and back', () => {
  const view = mountGuild()
  window.dispatchEvent(new Event('goonk-language'))
  view.guild.update(guildState())
  view.click('[data-guild-view]')
  expect(view.guild.active).toBe(false)
  expect(view.root.dataset.mageGuildView).toBe('classic')
  expect(view.resetView).toHaveBeenCalledOnce()
  expect(viewport.mount).toHaveBeenCalledWith(view.panel)
  expect(view.panel.querySelector('[data-guild-view]').textContent).toBe(
    'Mobile view',
  )
  view.click('[data-guild-view]')
  expect(view.root.dataset.mageGuildView).toBe('mobile')
  view.click('[data-guild-view]')
  view.guild.update(guildState())
  expect(viewport.mount).toHaveBeenCalledTimes(3)
  view.guild.update({ mode: 'map' })
  expect(view.root.querySelector('.mobile-mage-guild')).toBeNull()
  expect(view.root.dataset.mageGuildView).toBeUndefined()
  view.guild.update(guildState())
  expect(view.guild.active).toBe(false)
  view.guild.update({ mode: 'town' })
  view.guild.update(guildState())
  expect(view.guild.active).toBe(true)
  const removedClose = view.panel.querySelector('[data-guild-close]')
  view.guild.update({ mode: 'town' })
  removedClose.click()
  expect(view.command).not.toHaveBeenCalled()
  const disabled = document.createElement('button')
  disabled.disabled = true
  view.panel.append(disabled)
  view.guild.update(guildState({ town: 9 }))
  disabled.click()
  view.panel.querySelector('h2').click()
  expect(view.command).not.toHaveBeenCalled()
})
