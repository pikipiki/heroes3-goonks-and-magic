import {
  deploymentMessage,
  setDeploymentText,
} from './troop-deployment-page.mjs'
import {
  clampDeploymentCount,
  isValidDeploymentCount,
} from './troop-deployment-selection.mjs'
import type {
  DeploymentDraft,
  DeploymentTarget,
  DeploymentTroop,
} from './troop-deployment.types.mjs'

export function deploymentPanel(): HTMLElement {
  const panel = document.createElement('section')
  panel.className = 'progression-page troop-deployment-page'
  panel.setAttribute('role', 'dialog')
  panel.setAttribute('aria-modal', 'true')
  panel.setAttribute('aria-labelledby', 'troop-deployment-title')

  return panel
}

function deploymentOption(troop: DeploymentTroop): HTMLOptionElement {
  const option = document.createElement('option')
  option.value = String(troop.slot)
  option.textContent = `${troop.name} × ${troop.count}`
  option.disabled = troop.maximum < 1

  return option
}

export function paintTroopOptions(
  draft: DeploymentDraft,
  troops: readonly DeploymentTroop[],
): void {
  const select = draft.page.controls.troop
  const options = troops.map(({ slot, name, count, maximum }) => [
    slot,
    name,
    count,
    maximum,
  ])
  const troopListKey = JSON.stringify(options)

  if (draft.troopListKey !== troopListKey) {
    draft.troopListKey = troopListKey
    select.replaceChildren(...troops.map(deploymentOption))
  }

  select.value = String(draft.slot)
}

export function paintQuantity(
  draft: DeploymentDraft,
  maximum: number,
  waiting: boolean,
): void {
  const { count, range } = draft.page.controls
  const disabled = waiting || maximum < 1
  const inputMax = String(Math.max(1, maximum))

  draft.count = clampDeploymentCount(draft.count, maximum)
  const value = String(draft.count)

  for (const input of [count, range]) {
    input.max = inputMax
    if (document.activeElement !== input && input.value !== value) {
      input.value = value
    }

    input.disabled = disabled
  }
}

function deploymentSummary(
  draft: DeploymentDraft,
  troop: DeploymentTroop,
  target: DeploymentTarget | undefined,
  waiting: boolean,
): string {
  if (waiting) {
    return deploymentMessage('deployment.waiting')
  }

  if (draft.message !== undefined) {
    return draft.message
  }

  if (troop.maximum < 1) {
    return deploymentMessage('deployment.unavailable')
  }

  if (target?.available) {
    return `${troop.name} × ${draft.count} → ${target.x}, ${target.y}`
  }

  return deploymentMessage('deployment.destination')
}

export function paintControls(
  draft: DeploymentDraft,
  troop: DeploymentTroop,
  target: DeploymentTarget | undefined,
  waiting: boolean,
): void {
  const {
    troop: select,
    takeBack,
    decrease,
    increase,
    max: maximumButton,
    confirm,
    back,
    count,
    summary,
  } = draft.page.controls

  for (const control of [
    select,
    takeBack,
    decrease,
    increase,
    maximumButton,
    back,
  ]) {
    control.disabled = waiting
  }

  const validDraft = isValidDeploymentCount(Number(count.value), troop.maximum)
  const canConfirm = validDraft && target?.available === true

  confirm.disabled = waiting || !canConfirm
  setDeploymentText(summary, deploymentSummary(draft, troop, target, waiting))
}
