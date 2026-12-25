import { townOrders } from './engine/town-orders.mjs'
import type { PanelPress } from './town-building-panel.mjs'
import {
  findBuilding,
  isGrail,
  prerequisites,
  projectFor,
} from './town-building-model.mjs'
import type {
  BuildingProject,
  ConstructionBuilding,
  ConstructionState,
  ConstructionView,
} from './town-building-model.mjs'

export interface CommandParts {
  readonly body: HTMLElement
  readonly view: ConstructionView
  readonly getState: () => ConstructionState
  readonly back: () => boolean
  readonly closeSheet: () => void
  readonly command: (action: number, buildingId: number | null) => void
  readonly remember: (state: ConstructionState, goal: BuildingProject) => void
  readonly select: (state: ConstructionState, buildingId: number) => void
  readonly showTab: (state: ConstructionState, tab: string) => void
  readonly showBuilding: (
    state: ConstructionState,
    buildingId: number | undefined,
  ) => void
  readonly startConstruction: (
    state: ConstructionState,
    building: ConstructionBuilding,
  ) => void
}

type Command = (state: ConstructionState, value: string) => void

function pressStep(
  { view, remember, select }: CommandParts,
  state: ConstructionState,
  step: number,
) {
  const goal = findBuilding(state, view.selected)
  if (!view.project && goal && prerequisites(state, goal).length)
    remember(state, projectFor(state, goal))

  if (view.project?.steps.includes(step)) select(state, step)
}

function pressPrerequisite(
  { view, remember, select }: CommandParts,
  state: ConstructionState,
  prerequisite: number,
) {
  const goal = findBuilding(state, view.selected)
  if (!goal || goal.id === prerequisite) return

  const route = projectFor(state, goal)
  if (!route.steps.includes(prerequisite)) return

  if (!view.project) remember(state, route)

  select(state, prerequisite)
}

function pressAction(parts: CommandParts, state: ConstructionState) {
  const { view, command, closeSheet } = parts
  const building = findBuilding(state, view.selected)
  if (building?.built) {
    closeSheet()
    townOrders.openBuilding(command, building.id)

    return
  }

  if (!building?.allowed || !state.turn || view.construction !== undefined)
    return

  if (!isGrail(building)) parts.startConstruction(state, building)

  townOrders.construct(command, building.id)
  if (isGrail(building)) closeSheet()
}

export function createBuildingCommands(parts: CommandParts): PanelPress {
  const { view, getState, back, closeSheet, command } = parts
  const commands: readonly (readonly [string, Command])[] = [
    [
      'data-building-project-step',
      (state, step) => pressStep(parts, state, Number(step)),
    ],
    [
      'data-building-prerequisite',
      (state, step) => pressPrerequisite(parts, state, Number(step)),
    ],
    ['data-building-tab', parts.showTab],
    [
      'data-building-id',
      (state, building) => parts.showBuilding(state, Number(building)),
    ],
    [
      'data-building-grail',
      (state) => parts.showBuilding(state, state.buildings?.find(isGrail)?.id),
    ],
    [
      'data-building-improve',
      () => townOrders.improveBuilding(command, view.selected),
    ],
    ['data-building-action', (state) => pressAction(parts, state)],
  ]

  return (button) => {
    if (button.hasAttribute('data-building-back')) {
      if (!back()) closeSheet()

      return
    }

    const state = getState()
    if (state.mode !== (view.unlockRoute ? 'fort' : 'town')) return

    for (const [name, run] of commands) {
      const value = button.getAttribute(name)
      if (value === null) continue

      run(state, value)

      return
    }
  }
}
