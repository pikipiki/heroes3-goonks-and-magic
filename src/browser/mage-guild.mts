import { windowOrders } from './engine/game-orders.mjs'
import { closestTarget } from './closest-target.mjs'
import { getLanguage } from './locale-state.mjs'
import {
  guildHeader,
  guildLevels,
  guildShelf,
  guildShell,
  translator,
} from './mage-guild-markup.mjs'
import type { GuildState, NativePoint } from './mage-guild-markup.mjs'
import { required } from './required-value.mjs'
import { townBuildingCardImage } from './town-portrait.mjs'
import type { TownAsset } from './town-portrait.mjs'
import { renderMarkup, useScreenComponents } from './ui/material-components.mjs'
import { createNativeViewport } from './ui/native-viewport.mjs'
import type { NativeViewport } from './ui/native-viewport.mjs'

interface MageGuildOptions {
  readonly root: HTMLElement
  readonly command: (action: number) => void
  readonly pointer: (point: NativePoint, phase: number) => void
  readonly resetView: () => void
  readonly asset: TownAsset
}

type MageGuildState =
  | { readonly mode: 'mage-guild'; readonly mageGuild: GuildState }
  | { readonly mode?: string; readonly mageGuild?: undefined }

interface GuildModel extends MageGuildOptions {
  readonly panel: HTMLElement
  readonly viewport: NativeViewport
  guild: GuildState
  level: number
  selectedId: number | undefined
  classic: boolean
}

const levelSelector = '[data-guild-level-select]'

const focusIn = (panel: Element, selector: string) =>
  panel.querySelector<HTMLElement>(selector)?.focus({ preventScroll: true })

function render(model: GuildModel) {
  const { panel, viewport, guild, level, classic, asset } = model
  const french = getLanguage() === 'fr'
  const text = translator(french)
  const { count, built } = guildLevels(guild)
  const illustration = townBuildingCardImage(
    { townFaction: guild.faction },
    { key: `mageGuild${Math.max(1, built)}` },
    asset,
  )
  const header = guildHeader(illustration, classic, text)
  panel.setAttribute('aria-label', text('Tour de magie', 'Mage Guild'))
  viewport.restore()
  if (classic) {
    renderMarkup(panel, header)
    viewport.mount(panel)

    return
  }

  const shellKey = JSON.stringify([
    french,
    count,
    built,
    guild.town,
    illustration,
  ])
  if (
    panel.dataset.guildShell !== shellKey ||
    !panel.querySelector(levelSelector)
  ) {
    renderMarkup(panel, guildShell(header, count, level, text))
    panel.dataset.guildShell = shellKey
  }

  required(
    panel.querySelector<HTMLSelectElement>(levelSelector),
    'guild level selector',
  ).value = String(level)
  const shelf = required(
    panel.querySelector('.mage-guild-shelf'),
    'guild shelf',
  )
  shelf.setAttribute(
    'aria-label',
    `${text('Niveau de magie', 'Spell level')} ${level}`,
  )
  renderMarkup(shelf, guildShelf(guild, level, model.selectedId, text))
}

function switchView(model: GuildModel) {
  model.classic = !model.classic
  model.root.dataset.mageGuildView = model.classic ? 'classic' : 'mobile'
  model.resetView()
  render(model)
  focusIn(model.panel, '[data-guild-view]')
}

function inspect({ guild, level, pointer }: GuildModel, spellId: number) {
  const spell = guild.spells?.find(
    (item) => item.id === spellId && item.level === level,
  )
  if (spell) pointer(spell, 1)
}

function handleClick(model: GuildModel, event: Event) {
  const button = closestTarget<HTMLButtonElement>(event, 'button')
  if (!button || button.disabled) return

  if (button.hasAttribute('data-guild-close'))
    windowOrders.cancel(model.command)

  if (button.hasAttribute('data-guild-view')) switchView(model)

  const { allSpells } = model.guild
  if (button.hasAttribute('data-guild-all') && allSpells)
    model.pointer(allSpells, 1)

  const { guildSpell, guildInspect } = button.dataset
  if (guildSpell !== undefined) {
    model.selectedId = Number(guildSpell)
    render(model)
    focusIn(model.panel, '[data-guild-spell][aria-pressed=true]')
  }

  if (guildInspect !== undefined) inspect(model, Number(guildInspect))
}

function bindControls(model: GuildModel) {
  const { panel } = model
  window.addEventListener('goonk-language', () => {
    if (panel.isConnected) render(model)
  })
  panel.addEventListener('change', ({ target }) => {
    if (
      !(target instanceof HTMLSelectElement) ||
      !target.matches(levelSelector)
    )
      return

    model.level = Number(target.value)
    model.selectedId = undefined
    render(model)
  })
  panel.addEventListener(
    'error',
    (event) => {
      if (event.target instanceof HTMLImageElement) event.target.remove()
    },
    true,
  )
  panel.addEventListener('click', (event) => handleClick(model, event))
}

export function createMageGuild(options: MageGuildOptions) {
  const { root } = options
  const playArea = root.querySelector('.mobile-play')
  const panel = document.createElement('section')
  panel.className = 'mobile-mage-guild'
  const viewport = createNativeViewport(
    root.querySelector<HTMLElement>('#mobile-scene'),
    {
      className: 'mage-guild-native-viewport ui-screen-content',
    },
  )
  const model: GuildModel = {
    ...options,
    panel,
    viewport,
    guild: {},
    level: 1,
    selectedId: undefined,
    classic: false,
  }
  let signature = ''
  bindControls(model)

  function close(mode: string | undefined) {
    viewport.restore()
    if (panel.isConnected) {
      renderMarkup(panel, '')
      panel.remove()
      signature = ''
    }

    if (mode === 'town') model.classic = false

    delete root.dataset.mageGuildView
  }

  return {
    update(state: MageGuildState) {
      if (state.mode !== 'mage-guild') {
        close(state.mode)

        return
      }

      root.dataset.mageGuildView = model.classic ? 'classic' : 'mobile'
      const next = required(state.mageGuild, 'mage guild state')
      if (
        next.town !== model.guild.town ||
        model.level > Math.max(1, Number(next.levels))
      ) {
        model.level = 1
        model.selectedId = undefined
      }

      model.guild = next
      const key = JSON.stringify([next, getLanguage()])
      if (!panel.isConnected) {
        required(playArea, 'game area').append(panel)
        render(model)
        useScreenComponents(panel)
        signature = key

        return
      }

      if (key === signature) {
        if (model.classic) viewport.mount(panel)

        return
      }

      signature = key
      render(model)
    },
    get active() {
      return panel.isConnected && !model.classic
    },
  }
}
