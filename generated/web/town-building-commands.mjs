import { townOrders } from './engine/town-orders.mjs'
import {
  findBuilding,
  isGrail,
  prerequisites,
  projectFor,
} from './town-building-model.mjs'
function pressStep({ view, remember, select }, state, step) {
  const goal = findBuilding(state, view.selected)
  if (!view.project && goal && prerequisites(state, goal).length)
    remember(state, projectFor(state, goal))
  if (view.project?.steps.includes(step)) select(state, step)
}
function pressPrerequisite({ view, remember, select }, state, prerequisite) {
  const goal = findBuilding(state, view.selected)
  if (!goal || goal.id === prerequisite) return
  const route = projectFor(state, goal)
  if (!route.steps.includes(prerequisite)) return
  if (!view.project) remember(state, route)
  select(state, prerequisite)
}
function pressAction(parts, state) {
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
export function createBuildingCommands(parts) {
  const { view, getState, back, closeSheet, command } = parts
  const commands = [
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
