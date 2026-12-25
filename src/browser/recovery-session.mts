import { orderCodes } from './engine/order-codes.mjs'
import { gameOrders, lobbyOrders, windowOrders } from './engine/game-orders.mjs'
import { required } from './required-value.mjs'
import {
  activePhases,
  createProgress,
  resumePhases,
  settingsOf,
  type NativeState,
  type Progress,
  type RecoveryOptions,
  type Settings,
} from './recovery-progress.mjs'
import { findSave, type LocalSave } from './recovery-saves.mjs'
import { uiText } from './ui/material-components.mjs'

const choiceDuration = 1800
const longestPhase = 60000
const onlineSave = 'goonk-online-auto'
const gameModes = [
  'map',
  'town',
  'battle',
  'dialog',
  'recruit',
  'fort',
  'creature',
]
const closableModes = ['connecting', 'load', 'lobby', 'dialog']

const isGameSnapshot = ({ mode, day, heroId, townId }: NativeState) =>
  mode !== undefined &&
  gameModes.includes(mode) &&
  [day, heroId, townId].some((value) => value !== undefined)

function openFromMenu(settings: Settings, progress: Progress) {
  const { custom, campaign, newGame, manual, command } = settings

  const dismissWith = (action: number) => {
    progress.enter('dismissed')
    command(action)

    return true
  }

  if (custom) {
    progress.enter('custom-opening')
    gameOrders.openNewGame(command, custom[1])

    return true
  }

  if (campaign) return dismissWith(orderCodes.openCampaigns)

  if (newGame) return dismissWith(orderCodes.openNewGame)

  return manual && dismissWith(orderCodes.openSavedGames)
}

function createSaveChoice(settings: Settings, progress: Progress) {
  const { command, listSaves } = settings
  let candidates: readonly LocalSave[] = []

  function select(state: NativeState) {
    const entry = findSave(candidates, state.maps)
    progress.choose(entry)
    if (!entry) {
      progress.enter(
        'failed',
        uiText(
          'No compatible local save found. Choose a game manually.',
          'Aucune sauvegarde locale compatible. Choisis une partie manuellement.',
        ),
      )

      return
    }

    progress.enter('selecting')
    gameOrders.chooseSave(command, entry.index)
  }

  return {
    open() {
      candidates = listSaves().filter(({ name }) => name !== onlineSave)
      if (!candidates.length) {
        progress.enter('done')

        return
      }

      progress.enter('opening')
      gameOrders.openSavedGames(command)
    },
    advance(state: NativeState) {
      if (state.mode !== 'load' || !state.lobbyReady) return

      if (progress.phase === 'opening') {
        select(state)

        return
      }

      if (state.selectedIndex !== progress.chosen?.index) return

      if (progress.phase === 'selecting') progress.enter('ready')

      if (progress.phase !== 'ready' || progress.elapsed() < choiceDuration)
        return

      progress.requireRestart()
      progress.enter('starting')
      gameOrders.startGame(command)
    },
  }
}

function configureCustomGame(
  { mode, lobbyReady, customMap }: NativeState,
  { custom, command }: Settings,
  progress: Progress,
) {
  if (mode !== 'lobby' || !lobbyReady) return

  if (progress.phase === 'custom-configuring') {
    if (customMap) progress.enter('dismissed')

    return
  }

  progress.enter('custom-configuring')
  lobbyOrders.setRandomMap(command, required(custom, 'custom game'))
}

function createReturn({ command }: Settings, progress: Progress) {
  let closingScreen: string | undefined

  return (mode: string | undefined) => {
    if (mode === 'menu' && closingScreen) {
      progress.enter('dismissed')

      return
    }

    if (!mode || !closableModes.includes(mode) || closingScreen === mode) return

    closingScreen = mode
    windowOrders.cancel(command)
  }
}

const slowMessage = (returning: boolean) =>
  returning
    ? uiText(
        'Returning to the main menu is taking too long.',
        'Le retour au menu prend trop de temps.',
      )
    : uiText(
        'Resuming the game is taking too long.',
        'La reprise prend trop de temps.',
      )

export function createSessionRecovery(options: RecoveryOptions) {
  const settings = settingsOf(options)
  const { skipResume, hosted, onRestart, onMenu } = settings
  const progress = createProgress(settings)
  const saveChoice = createSaveChoice(settings, progress)
  const returnToMenu = createReturn(settings, progress)
  let checked = false
  let lastState: NativeState | undefined

  function attempt(action: () => void) {
    try {
      action()
    } catch (error) {
      progress.enter('failed', String(error))
    }
  }

  function begin({ mode }: NativeState) {
    if (mode === 'menu' && openFromMenu(settings, progress)) return

    if (skipResume || hosted || mode !== 'menu') progress.enter('done')
    else attempt(saveChoice.open)
  }

  function leaveToMenu() {
    if (lastState?.mode !== 'menu') return false

    progress.enter('dismissed')
    onMenu(lastState)

    return true
  }

  return {
    get phase() {
      return progress.phase
    },
    update(state: NativeState) {
      const { phase } = progress
      lastState = state
      if (phase === 'returning') returnToMenu(state.mode)
      else if (isGameSnapshot(state)) {
        checked = true
        if (phase !== 'done') progress.enter('done')
      } else if (!checked) {
        checked = true
        begin(state)
      } else if (phase === 'custom-opening' || phase === 'custom-configuring')
        configureCustomGame(state, settings, progress)
      else if (resumePhases.includes(phase))
        attempt(() => saveChoice.advance(state))
    },
    tick() {
      const { phase } = progress
      const returning = phase === 'returning'
      if (progress.elapsed() <= longestPhase) return

      if (!returning && !resumePhases.includes(phase)) return

      if (returning && leaveToMenu()) return

      if (returning) progress.requireRestart()

      progress.enter('failed', slowMessage(returning))
    },
    wake: progress.wake,
    dismiss() {
      const { phase } = progress
      if (phase === 'starting' || phase === 'returning') return false

      checked = true
      if (progress.restartNeeded) onRestart()
      else if (phase !== 'failed' || !leaveToMenu()) {
        progress.enter('returning')
        returnToMenu(lastState?.mode)
      }

      return true
    },
    get intercept() {
      return activePhases.includes(progress.phase)
    },
  }
}
