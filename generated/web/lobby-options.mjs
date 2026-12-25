import { lobbyLocks } from './lobby-locks.mjs'
import { createMapRequest } from './lobby-map-request.mjs'
const RANDOM_TOWN = -1
export function createLobbyOptions({ send, readScreen, readEngine, onChange }) {
  const request = createMapRequest({
    getState: readEngine,
    isBlocked,
    command: send,
    onChange,
  })
  function isBlocked() {
    return lobbyLocks(readScreen()).generate
  }
  function read() {
    return { generating: request.pending, failure: request.failure }
  }
  function isStarting() {
    return request.starting
  }
  function generate(draft) {
    const { players, humans, size, underground } = draft
    const { lobby, requestedTown } = readScreen()
    const town = requestedTown ?? lobby.selectedFaction ?? RANDOM_TOWN
    request.generate([players, humans, size, underground ? 1 : 0, town])
  }
  return {
    read,
    isStarting,
    observe: request.observe,
    abandon: request.abandon,
    generate,
  }
}
