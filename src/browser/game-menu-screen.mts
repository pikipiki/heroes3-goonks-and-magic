import { canJoinHostedMatch } from './engine/engine-gate.mjs'
import { gameOrders } from './engine/game-orders.mjs'
import { required } from './required-value.mjs'
import { readGameMenu } from './engine/state-check.mjs'
import { createMenuNavigation } from './game-menu-navigation.mjs'
import { createMenuRequests } from './game-menu-requests.mjs'
import { newsOf } from './game-menu-state.mjs'
import { createGameMenuStore } from './game-menu-store.mjs'
import { requestedHostedMatch } from './hosted-turn-notifications.mjs'
import { getLanguage } from './locale-state.mjs'
import { createMapSettings } from './map-settings.mjs'
import { createHostedMatchPage } from './menu-hosted-match.mjs'
import { createMenuSound } from './menu-sound.mjs'
import { createStorageMeasure } from './menu-storage.mjs'
import { spellIconURL } from './spell-icons.mjs'
import { createTurnNotifications } from './turn-notifications.mjs'
import { showGameMenu } from './ui/mui-runtime.mjs'
import type { AutosaveStatus } from './autosave.mjs'
import type { EngineState } from './engine/engine-state.mjs'
import type { SendOrder } from './engine/order-codes.mjs'
import type { StateSource } from './engine/state-store.mjs'
import type { MenuNavigation } from './game-menu-navigation.mjs'
import type { MenuRequests } from './game-menu-requests.mjs'
import type { GameMenuScreenState } from './game-menu-state.mjs'
import type { MapSettings } from './map-settings.mjs'
import type { SoundNews } from './menu-sound.mjs'
import type { ListFiles, StorageMeasure } from './menu-storage.mjs'

export interface GameMenuActions
  extends
    Omit<MenuRequests, 'settleSave'>,
    Pick<MenuNavigation, 'back' | 'close' | 'show'> {
  readonly mountHostedMatch: (host: HTMLElement | null) => () => void
}

export interface GameMenuPictures {
  readonly mapMovement: string
  readonly enemyMovement: string
  readonly battleMovement: string
  readonly spellSelection: string
}

export interface GameMenuServices {
  readonly root: Element
  readonly state: StateSource<GameMenuScreenState>
  readonly actions: GameMenuActions
  readonly pictures: GameMenuPictures
  readonly hostname: string
}

export interface GameMenuOptions {
  readonly host: Element
  readonly root: Element
  readonly toggle: HTMLElement
  readonly send: SendOrder
  readonly listFiles: ListFiles
}

export interface GameMenuScreen {
  readonly isReady: () => boolean
  readonly observe: (state: EngineState) => void
  readonly settleSave: (result: AutosaveStatus) => void
  readonly openHome: () => void
  readonly openHostedMatch: () => void
}

const SETTING_SPELLS = {
  mapMovement: 8,
  enemyMovement: 4,
  battleMovement: 53,
  spellSelection: 15,
}

const HOME_MODE = 'menu'
const LEFT_GAME_MODES: readonly unknown[] = ['connecting', 'lobby', HOME_MODE]

function settingPictures(): GameMenuPictures {
  return {
    mapMovement: spellIconURL(SETTING_SPELLS.mapMovement),
    enemyMovement: spellIconURL(SETTING_SPELLS.enemyMovement),
    battleMovement: spellIconURL(SETTING_SPELLS.battleMovement),
    spellSelection: spellIconURL(SETTING_SPELLS.spellSelection),
  }
}

function createMatchOpener(
  open: (matchId: string) => void,
): (mode: string | undefined) => void {
  let requestedMatch = requestedHostedMatch()

  function openRequestedMatch(mode: string | undefined): void {
    if (
      requestedMatch &&
      window.goonkHostedAlerts &&
      mode === HOME_MODE &&
      canJoinHostedMatch(window.Module)
    ) {
      open(requestedMatch)
      requestedMatch = null
    }
  }

  return openRequestedMatch
}

export function createGameMenuScreen({
  host,
  root,
  toggle,
  send,
  listFiles,
}: GameMenuOptions): GameMenuScreen {
  function sendMovement({ moveTime, hideEnemyMoves }: MapSettings): void {
    gameOrders.setMovementSpeed(send, moveTime, hideEnemyMoves)
  }

  function changeSound(news?: SoundNews): void {
    menu.update(news ? { status: newsOf(news) } : {})
  }

  function changeStorage(storage: StorageMeasure): void {
    menu.update({ storage })
  }

  const instruments = {
    sound: createMenuSound({ send, onChange: changeSound }),
    movement: createMapSettings({ send: sendMovement }),
    alerts: createTurnNotifications({ language: getLanguage }),
  }
  const menu = createGameMenuStore(instruments)
  const hosted = createHostedMatchPage(() => navigation.close())
  const navigation = createMenuNavigation({
    menu,
    hosted,
    toggle,
    measureStorage: createStorageMeasure(listFiles, changeStorage),
  })
  const { settleSave, ...requests } = createMenuRequests({
    menu,
    send,
    ...instruments,
  })
  const openRequestedMatch = createMatchOpener(navigation.openHostedMatch)

  function observe(received: EngineState): void {
    const state = required(received, 'game state')
    const game = readGameMenu(state) ?? menu.read().game

    instruments.movement.observe(game.mapSettings)
    void instruments.alerts.update(game)
    instruments.sound.observe(game.audioMuted)
    menu.update({ game })

    if (menu.read().leaving && LEFT_GAME_MODES.includes(game.mode)) {
      menu.update({ leaving: false })
      navigation.close()
    }

    openRequestedMatch(state.mode)

    const { muted, ready } = instruments.sound.read()

    window.goonkGameMenuState = { muted, ready, native: state }
  }

  function isReady(): boolean {
    return instruments.sound.read().ready
  }

  function openHostedMatch(): void {
    navigation.openHostedMatch()
  }

  showGameMenu(host, {
    root,
    state: menu,
    actions: {
      ...requests,
      back: navigation.back,
      close: navigation.close,
      show: navigation.show,
      mountHostedMatch: hosted.mount,
    },
    pictures: settingPictures(),
    hostname: location.hostname,
  })

  return {
    isReady,
    observe,
    settleSave,
    openHome: navigation.openHome,
    openHostedMatch,
  }
}
