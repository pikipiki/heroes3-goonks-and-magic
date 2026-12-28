import { heroOrders } from './engine/hero-orders.mjs'
import {
  clearSelection,
  heroArmyOf,
  heroIdOf,
  heroOf,
  isOwned,
} from './hero-sheet-data.mjs'
import {
  createHeroHenchmanActions,
  decodeHenchmanAction,
} from './hero-henchman-actions.mjs'
import {
  describeHeroSheetChoices,
  findHeroSheetNavigationChoice,
} from './hero-sheet-shell-navigation.mjs'
import { createHeroWarMachineActions } from './hero-war-machine-actions.mjs'
import { getLanguage } from './locale-state.mjs'
import { readMessage } from './ui/mui-runtime.mjs'
const HOLD_IN_RESERVE = '0'
const RETURN_TO_SERVICE = '1'
const DESTROY_MACHINE = '2'
export function createHeroArmyDockActions(
  session,
  army,
  manage,
  troopEquipment,
) {
  const {
    changeSplit: onStepSplit,
    showDetails: onInspect,
    toggleSplit: onToggleSplit,
  } = army
  function onEquipment(trigger) {
    troopEquipment.show(session.armySlot, trigger)
  }
  function onManage() {
    const troops = heroArmyOf(session)
    const { armySlot } = session
    if (troops && armySlot !== null) {
      manage(troops.id, armySlot)
    }
  }
  function onTypeSplit(rawValue) {
    army.typeSplit(Number(rawValue))
  }
  return {
    onEquipment,
    onManage,
    onInspect,
    onToggleSplit,
    onTypeSplit,
    onStepSplit,
  }
}
function heroActions(options) {
  const { command, render, session } = options
  const machines = createHeroWarMachineActions({ session, command })
  const controlHenchman = createHeroHenchmanActions({
    session,
    command,
    render,
  })
  function changeMachine({ dataset }) {
    const artifact = Number(dataset['warMachine'])
    const action = dataset['warMachineActive']
    if (action === DESTROY_MACHINE) {
      machines.requestDestruction(artifact)
      return
    }
    if (action === HOLD_IN_RESERVE || action === RETURN_TO_SERVICE) {
      machines.changeParticipation(artifact, action === RETURN_TO_SERVICE)
    }
  }
  function chooseHenchmanAction({ dataset }) {
    const action = decodeHenchmanAction(dataset)
    if (action) {
      controlHenchman(action)
    }
  }
  return [
    ['data-hero-espionage', () => heroOrders.spy(command, heroIdOf(session))],
    ['data-war-machine', changeMachine],
    ['data-henchman-action', chooseHenchmanAction],
  ]
}
export function createHeroSheetNavigation({
  command,
  notify,
  render,
  session,
  showClassic,
}) {
  function chooseNavigation(value) {
    const language = getLanguage()
    const choices = describeHeroSheetChoices(session, language)
    const choice = findHeroSheetNavigationChoice(choices, value)
    if (!choice) {
      return
    }
    if (choice.kind === 'tab') {
      session.destination = null
      session.tab = choice.value
      clearSelection(session)
      render()
      return
    }
    if (choice.value === 'classic') {
      showClassic()
      return
    }
    heroOrders.refreshArtifacts(command, heroIdOf(session))
    notify(readMessage('heroSheet.rebalanceRequested', language))
  }
  function openCommander() {
    heroOrders.openCommander(command)
  }
  function close() {
    heroOrders.close(command)
  }
  return { chooseNavigation, openCommander, close }
}
function sheetActions(options) {
  const { army } = options
  const { chooseNavigation, close, openCommander } =
    createHeroSheetNavigation(options)
  return [
    ['data-hero-commander', openCommander],
    ['data-hero-classic', () => chooseNavigation('classic')],
    ['data-hero-source-rebalance', () => chooseNavigation('rebalance')],
    ['data-hero-close', close],
    [
      'data-hero-tab',
      ({ dataset }) => chooseNavigation(String(dataset['heroTab'])),
    ],
    [
      'data-army-slot',
      ({ dataset }, { target }) =>
        army.pressSlot(
          Number(dataset['armySlot']),
          target instanceof Element && !!target.closest('.hero-army-slot-art'),
        ),
    ],
  ]
}
export const createSheetActions = (options) => [
  ...heroActions(options),
  ...sheetActions(options),
]
