import { readMageGuild } from './engine/state-check.mjs'
import { createStateStore } from './engine/state-store.mjs'
import { required } from './required-value.mjs'
import { spellIconURL } from './spell-icons.mjs'
import { townBuildingCardImage } from './town-portrait.mjs'
import { useScreenComponents } from './ui/material-components.mjs'
import { disposeMaterialRoot, showMageGuild } from './ui/mui-runtime.mjs'
import { createNativeViewport } from './ui/native-viewport.mjs'
import type { GuildPoint, MageGuildState } from './engine/mage-guild-schema.mjs'
import type { SendOrder } from './engine/order-codes.mjs'
import type { StateSource, StateStore } from './engine/state-store.types.mjs'
import type { TownAsset } from './town-portrait.mjs'
import type { AttachNative } from './ui/native-viewport.mjs'

export interface MageGuildScreenState {
  readonly guild: MageGuildState
  readonly level: number
  readonly spellId: number | null
  readonly classic: boolean
}

export interface MageGuildActions {
  readonly chooseLevel: (level: number) => void
  readonly chooseSpell: (spellId: number) => void
  readonly press: (point: GuildPoint) => void
  readonly toggleView: () => void
}

export interface MageGuildPictures {
  readonly building: (guild: MageGuildState) => string | undefined
  readonly spell: (spellId: number) => string
}

export interface MageGuildServices {
  readonly state: StateSource<MageGuildScreenState>
  readonly send: SendOrder
  readonly actions: MageGuildActions
  readonly pictures: MageGuildPictures
  readonly attachScene: AttachNative
}

export interface MageGuildOptions {
  readonly root: HTMLElement
  readonly command: SendOrder
  readonly pointer: (point: GuildPoint, phase: number) => void
  readonly resetView: () => void
  readonly asset: TownAsset
}

export interface MageGuildScreen {
  readonly update: (state: MageGuildFrame) => void
  readonly active: boolean
}

interface MageGuildFrame {
  readonly mode?: string
  readonly mageGuild?: unknown
}

const GUILD_MODE = 'mage-guild'
const TOWN_MODE = 'town'
const PRESS_PHASE = 1
const FIRST_LEVEL = 1

const FIRST_VIEW: MageGuildScreenState = {
  guild: { town: -1, levels: 0, built: 0 },
  level: FIRST_LEVEL,
  spellId: null,
  classic: false,
}

function keepView(
  current: MageGuildScreenState,
  guild: MageGuildState,
): MageGuildScreenState {
  const sameTown = guild.town === current.guild.town
  const levelExists = current.level <= Math.max(FIRST_LEVEL, guild.levels)

  return sameTown && levelExists
    ? { ...current, guild }
    : { ...current, guild, level: FIRST_LEVEL, spellId: null }
}

function createPictures(asset: TownAsset): MageGuildPictures {
  function building({ faction, built }: MageGuildState): string | undefined {
    return townBuildingCardImage(
      { townFaction: faction },
      { key: `mageGuild${Math.max(FIRST_LEVEL, built)}` },
      asset,
    )
  }

  return { building, spell: spellIconURL }
}

function createActions(
  state: StateStore<MageGuildScreenState>,
  { root, pointer, resetView }: MageGuildOptions,
): MageGuildActions {
  function chooseLevel(level: number): void {
    state.publish({ ...state.read(), level, spellId: null })
  }

  function chooseSpell(spellId: number): void {
    state.publish({ ...state.read(), spellId })
  }

  function press(point: GuildPoint): void {
    pointer(point, PRESS_PHASE)
  }

  function toggleView(): void {
    const classic = !state.read().classic

    showViewOn(root, classic)
    resetView()
    state.publish({ ...state.read(), classic })
  }

  return { chooseLevel, chooseSpell, press, toggleView }
}

function showViewOn(root: HTMLElement, classic: boolean): void {
  root.dataset['mageGuildView'] = classic ? 'classic' : 'mobile'
}

export function createMageGuild(options: MageGuildOptions): MageGuildScreen {
  const { root, command, asset } = options
  const panel = document.createElement('section')
  const state = createStateStore(FIRST_VIEW)

  const services: MageGuildServices = {
    state,
    send: command,
    actions: createActions(state, options),
    pictures: createPictures(asset),
    attachScene: createNativeViewport(
      required(root.querySelector('#mobile-scene'), 'game scene'),
    ),
  }

  panel.className = 'mobile-mage-guild'

  function open(): void {
    required(root.querySelector('.mobile-play'), 'game area').append(panel)
    showMageGuild(panel, services)
    useScreenComponents(panel)
  }

  function close(mode: string | undefined): void {
    if (panel.isConnected) {
      disposeMaterialRoot(panel, false)
      panel.remove()
    }

    if (mode === TOWN_MODE) {
      state.publish({ ...state.read(), classic: false })
    }

    delete root.dataset['mageGuildView']
  }

  function update(frame: MageGuildFrame): void {
    const { mode, mageGuild } = frame

    if (mode !== GUILD_MODE) {
      close(mode)

      return
    }

    const current = state.read()

    showViewOn(root, current.classic)
    state.publish(keepView(current, readMageGuild(mageGuild) ?? current.guild))

    if (!panel.isConnected) {
      open()
    }
  }

  return {
    update,
    get active() {
      return panel.isConnected && !state.read().classic
    },
  }
}
