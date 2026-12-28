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
import type { ArmyActions } from './hero-army-actions.mjs'
import type { HeroSession } from './hero-sheet-data.mjs'
import type { TroopEquipment } from './troop-equipment.mjs'
import type { HeroArmyDockActions } from '../components/hero/HeroArmyDock/HeroArmyDock.types'
import type { HeroSheetShellActions } from '../components/hero/HeroSheetShell/HeroSheetShell.types'

export interface SheetActionOptions {
  readonly session: HeroSession
  readonly army: ArmyActions
  readonly command: (action: number, ...values: number[]) => void
  readonly notify: (message: string) => void
  readonly render: () => void
  readonly showClassic: () => void
}

type SheetAction = (button: HTMLButtonElement, event: Event) => void
type NamedActions = readonly (readonly [string, SheetAction])[]

const HOLD_IN_RESERVE = '0'
const RETURN_TO_SERVICE = '1'
const DESTROY_MACHINE = '2'

export function createHeroArmyDockActions(
  session: HeroSession,
  army: ArmyActions,
  manage: (army: number, slot: number) => void,
  troopEquipment: TroopEquipment,
): HeroArmyDockActions {
  const {
    changeSplit: onStepSplit,
    showDetails: onInspect,
    toggleSplit: onToggleSplit,
  } = army

  function onEquipment(trigger: HTMLElement): void {
    troopEquipment.show(session.armySlot, trigger)
  }

  function onManage(): void {
    const troops = heroArmyOf(session)
    const { armySlot } = session
    if (troops && armySlot !== null) {
      manage(troops.id, armySlot)
    }
  }

  function onTypeSplit(rawValue: string): void {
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

function heroActions(options: SheetActionOptions): NamedActions {
  const { command, render, session } = options
  const machines = createHeroWarMachineActions({ session, command })
  const controlHenchman = createHeroHenchmanActions({
    session,
    command,
    render,
  })

  function changeMachine({ dataset }: HTMLButtonElement): void {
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

  function chooseHenchmanAction({ dataset }: HTMLButtonElement): void {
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
}: Pick<
  SheetActionOptions,
  'command' | 'notify' | 'render' | 'session' | 'showClassic'
>): HeroSheetShellActions {
  function chooseNavigation(value: string): void {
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

  function openCommander(): void {
    heroOrders.openCommander(command)
  }

  function close(): void {
    heroOrders.close(command)
  }

  return { chooseNavigation, openCommander, close }
}

function sheetActions(options: SheetActionOptions): NamedActions {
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

export const createSheetActions = (
  options: SheetActionOptions,
): NamedActions => [...heroActions(options), ...sheetActions(options)]
