import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { localeSession } from '../../web/locale-state.mjs'
import { createOnlineLobby } from '../../web/online-lobby.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { playerControls } from './mobile-user-fixtures.mts'

type LobbyState = Parameters<ReturnType<typeof createOnlineLobby>['update']>[0]
type Language = typeof localeSession.language

declare const window: {
  Module?: { _vcmiOnlineRoomAction: unknown }
}

const answerLimit = 6000
const scenarios = ['Arena', 'Duel'].map((name, index) => ({
  index,
  name,
  path: `maps/${name}.h3m`,
  width: 72,
  height: 72,
  players: 2,
  humanCastleChoices: 2,
}))
const room = {
  mode: 'online-lobby',
  onlinePage: 'match',
  onlineHost: true,
  onlineRoomLimit: 2,
  onlinePlayerCount: 2,
  onlineScenarios: scenarios,
  onlineScenarioIndex: 0,
  selectedMap: 'Arena',
  onlineScenarioFits: true,
}
const words = {
  en: {
    pick: 'Choose a scenario',
    start: 'Start game',
    starting: 'Starting…',
    back: 'Back to room',
    refused:
      'The game did not confirm this scenario. Try again or choose another one.',
    silent: 'No answer from the game yet. Wait a moment or try again.',
  },
  fr: {
    pick: 'Choisir un scénario',
    start: 'Commencer',
    starting: 'Démarrage…',
    back: 'Retour au salon',
    refused:
      'Le jeu n’a pas confirmé ce scénario. Réessaie ou choisis-en un autre.',
    silent: 'Le jeu n’a pas encore répondu. Patiente un instant ou réessaie.',
  },
}

interface ObjectKeysDouble {
  keys(object: typeof words): Language[]
}

declare const Object: ObjectKeysDouble

const languages = Object.keys(words)

let command: Parameters<typeof createOnlineLobby>[1]
let notify: Parameters<typeof createOnlineLobby>[3]
let lobby: ReturnType<typeof createOnlineLobby>
let player: ReturnType<typeof playerControls>

beforeEach(() => {
  vi.useFakeTimers()

  const root = document.createElement('main')
  const play = document.createElement('div')

  play.className = 'mobile-play'
  root.append(play)
  document.body.append(root)
  window.Module = { _vcmiOnlineRoomAction: vi.fn() }
  command = vi.fn()
  notify = vi.fn()
  lobby = createOnlineLobby(root, command, vi.fn(), notify)
  player = playerControls(root)
})

afterEach(() => {
  vi.useRealTimers()
  installScreenComponents().dispose()
  document.body.replaceChildren()
  delete window.Module
  localeSession.language = 'en'
})

function publishAfter(milliseconds: number, state: LobbyState = room) {
  vi.advanceTimersByTime(milliseconds)
  lobby.update(state)
}

async function chooseDuel(text: { readonly pick: string }) {
  await player.press(text.pick)
  await player.press(/Duel/u)

  expect(command).toHaveBeenLastCalledWith(84, 1)
}

it.each(languages)(
  'lets the host start again when a scenario choice is not confirmed in %s',
  async (language) => {
    localeSession.language = language

    const text = words[language]

    lobby.update(room)

    expect(player.button(text.start).disabled).toBe(false)

    await chooseDuel(text)
    publishAfter(answerLimit - 1)

    expect(notify).not.toHaveBeenCalled()

    publishAfter(1)
    publishAfter(1000)

    expect(notify).toHaveBeenCalledExactlyOnceWith(text.refused)

    expect(player.button(/Duel/u).disabled).toBe(false)

    await player.press(text.back)

    expect(player.button(text.start).disabled).toBe(false)

    await player.press(text.start)

    expect(command).toHaveBeenLastCalledWith(22)
    expect(player.button(text.starting).disabled).toBe(true)

    publishAfter(answerLimit)

    expect(notify).toHaveBeenLastCalledWith(text.silent)
    expect(player.button(text.start).disabled).toBe(false)
  },
)

it.each(languages)(
  'releases the room when the suggested scenario is not confirmed in %s',
  (language) => {
    localeSession.language = language

    const text = words[language]

    if (scenarios[1] === undefined) {
      throw new Error('Missing fixture entry')
    }

    const suggested = { ...scenarios[1], width: 36, castleChoice: true }

    if (scenarios[0] === undefined) {
      throw new Error('Missing fixture entry')
    }

    const suggestedRoom = {
      ...room,
      onlineScenarios: [scenarios[0], suggested],
    }

    lobby.update(suggestedRoom)

    expect(command).toHaveBeenCalledExactlyOnceWith(84, 1)
    expect(player.button(text.start).disabled).toBe(true)

    publishAfter(answerLimit, suggestedRoom)

    expect(notify).toHaveBeenCalledExactlyOnceWith(text.refused)
    expect(player.button(text.start).disabled).toBe(false)

    publishAfter(answerLimit, suggestedRoom)

    expect(notify).toHaveBeenCalledOnce()
    expect(command).toHaveBeenCalledOnce()
  },
)

it('stays quiet when the scenario is confirmed or the room is left in time', async () => {
  const confirmed = { ...room, onlineScenarioIndex: 1, selectedMap: 'Duel' }
  const browser = { mode: 'online-lobby', onlinePage: 'browser' }

  lobby.update(room)
  await chooseDuel(words.en)
  publishAfter(answerLimit, confirmed)
  publishAfter(answerLimit, confirmed)

  expect(player.button(words.en.start).disabled).toBe(false)

  lobby.update(room)
  await chooseDuel(words.en)
  publishAfter(answerLimit, browser)
  publishAfter(answerLimit, browser)

  expect(notify).not.toHaveBeenCalled()
})
