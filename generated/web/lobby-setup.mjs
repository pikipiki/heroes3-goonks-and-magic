import { readLobby } from './engine/state-check.mjs'
import { createStateStore } from './engine/state-store.mjs'
import { factionArtPaths } from './faction-art.mjs'
import { EMPTY_LOBBY } from './lobby-locks.mjs'
import { createLobbyRequests } from './lobby-requests.mjs'
import { createPictureLibrary } from './picture-library.mjs'
import { previewSource } from './scenario-preview-source.mjs'
import { warmSetupChoiceIcons } from './setup-choice-icons.mjs'
import { showLobby } from './ui/mui-runtime.mjs'
const LOBBY_KIND = 'lobby'
const RANDOM_TOWN = { id: -1 }
function isLobby({ mode }) {
  return mode === LOBBY_KIND
}
export function createLobbySetup({ root, menu, send, onChange }) {
  const state = createStateStore(EMPTY_LOBBY)
  const library = createPictureLibrary()
  let engine = {}
  const requests = createLobbyRequests({ state, send, readEngine, onChange })
  void warmSetupChoiceIcons()
  function readEngine() {
    return engine
  }
  function warmTowns({ factions = [], players = [] }) {
    const playerTowns = players.flatMap((player) => player.factions ?? [])
    library.warm(
      [RANDOM_TOWN, ...factions, ...playerTowns].flatMap(factionArtPaths),
    )
  }
  function open() {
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
  function observe(next) {
    return requests.observe(next, isLobby(next))
  }
  function update(next) {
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
