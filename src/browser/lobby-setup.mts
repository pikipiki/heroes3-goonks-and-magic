import { readLobby } from './engine/state-check.mjs'
import { createStateStore } from './engine/state-store.mjs'
import { factionArtPaths } from './faction-art.mjs'
import { EMPTY_LOBBY } from './lobby-locks.mjs'
import { createLobbyRequests } from './lobby-requests.mjs'
import { createPictureLibrary } from './picture-library.mjs'
import { previewSource } from './scenario-preview-source.mjs'
import { warmSetupChoiceIcons } from './setup-choice-icons.mjs'
import { showLobby } from './ui/mui-runtime.mjs'
import type { LobbyState } from './engine/lobby-schema.mjs'
import type { LobbyScreenState } from './lobby-locks.types.mjs'
import type { MapRequestState } from './lobby-map-request.mjs'
import type { LobbySetup, LobbySetupOptions } from './lobby-setup.types.mjs'

const LOBBY_KIND = 'lobby'
const RANDOM_TOWN = { id: -1 }

function isLobby({ mode }: MapRequestState): boolean {
  return mode === LOBBY_KIND
}

export function createLobbySetup({
  root,
  menu,
  send,
  onChange,
}: LobbySetupOptions): LobbySetup {
  const state = createStateStore<LobbyScreenState>(EMPTY_LOBBY)
  const library = createPictureLibrary()
  let engine: MapRequestState = {}
  const requests = createLobbyRequests({ state, send, readEngine, onChange })

  void warmSetupChoiceIcons()

  function readEngine(): MapRequestState {
    return engine
  }

  function warmTowns({ factions = [], players = [] }: LobbyState): void {
    const playerTowns = players.flatMap((player) => player.factions ?? [])

    library.warm(
      [RANDOM_TOWN, ...factions, ...playerTowns].flatMap(factionArtPaths),
    )
  }

  function open(): void {
    if (menu.dataset['kind'] === LOBBY_KIND) {
      return
    }

    menu.dataset['kind'] = LOBBY_KIND
    showLobby(menu, {
      root,
      state,
      library,
      previews: previewSource,
      send,
      actions: requests.actions,
    })
  }

  function observe(next: MapRequestState): boolean {
    return requests.observe(next, isLobby(next))
  }

  function update(next: MapRequestState): void {
    engine = next

    if (!isLobby(next)) {
      requests.forget()

      return
    }

    const current = readLobby(next)

    if (current) {
      warmTowns(current)
      requests.settle(current)
    }

    open()
  }

  return {
    observe,
    update,
    isStarting: requests.isStarting,
    abandon: requests.abandon,
  }
}
