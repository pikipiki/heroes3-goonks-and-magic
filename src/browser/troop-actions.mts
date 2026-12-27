import { armyOrders } from './engine/army-orders.mjs'
import { closestTarget } from './closest-target.mjs'
import { createDialogOpener } from './dialog-opener.mjs'
import { getLanguage } from './locale-state.mjs'
import { required } from './required-value.mjs'
import { createTimer } from './timed-wait.mjs'
import {
  restoreMovedActions,
  uiText,
  useScreenComponents,
} from './ui/material-components.mjs'
import { useModalBoundary } from './ui/modal-boundary.mjs'
import { paintTroopActions } from './ui/mui-runtime.mjs'

import type {
  TroopActionsDisplay,
  TroopChoice,
} from '../pages/TroopActionsPresentation/mountTroopActions.types.js'
import type { TroopDismissConfirmationProps } from '../components/hero/TroopDismissConfirmation/TroopDismissConfirmation.types.js'

import type {
  Army,
  Progress,
  Selection,
  Troop,
  TroopActionOptions,
  TroopActionState,
  TroopView,
} from './troop-actions.types.mjs'

const answerLimit = 5000
const idle: Progress = { confirming: false, pending: false, message: '' }

function loadIcon(name: string) {
  const icon = new Image()
  const address = `./h3-theme/${name}.svg`
  icon.src = new URL(address, import.meta.url).href
  icon.decode?.().catch(() => {})
}

if (typeof Image !== 'undefined')
  for (const name of ['troop-leave', 'troop-dismiss']) loadIcon(name)

const stackCount = ({ slots }: Army) => [slots].flat().filter(Boolean).length

export function troopActionCapabilities(
  state: TroopActionState,
  armyId: number,
  slot: number,
) {
  const army = state.armies?.find((candidate) => candidate.id === armyId)
  const unit = army?.slots?.[slot]
  const owned = state.heroWindow?.owned !== false && Boolean(state.turn)
  const deploy = state.troopDeployment
  const dismiss =
    owned &&
    Boolean(army && unit) &&
    (unit?.canDismiss ?? (!army?.needsLastStack || stackCount(army) > 1))
  const leave =
    owned &&
    Boolean(unit) &&
    deploy?.heroId === armyId &&
    deploy.troops.some((troop) => troop.slot === slot && troop.maximum > 0) &&
    deploy.targets.some((target) => target.available)

  return { army, unit, dismiss, leave }
}

function confirmationCopy(): TroopDismissConfirmationProps {
  const title = uiText('Dismiss this troop?', 'Renvoyer cette troupe ?')
  const body = uiText(
    'All creatures in this stack will leave your army permanently. They will not remain on the map.',
    'Toutes les créatures de cette troupe quitteront définitivement ton armée. Elles ne resteront pas sur la carte.',
  )

  return { title, body }
}

function lastStackNote({ army, unit }: TroopView): string | null {
  if (!army.needsLastStack || stackCount(army) !== 1) {
    return null
  }

  return unit.count > 1
    ? uiText(
        'The hero must keep at least one creature. Split this stack first to keep some of them.',
        'Le héros doit garder au moins une créature. Scinde cette troupe pour en garder une partie.',
      )
    : uiText(
        'The hero must keep their last creature.',
        'Le héros doit garder sa dernière créature.',
      )
}

function leaveNote({ leave, inTown }: TroopView): string | null {
  if (leave) {
    return null
  }

  return inTown
    ? uiText(
        'Close the town and open the hero army to leave troops on the map.',
        'Ferme le château et ouvre l’armée du héros pour laisser une troupe sur la carte.',
      )
    : uiText(
        'Leaving troops requires a hero on land, an eligible troop and an empty adjacent tile.',
        'Pour laisser une troupe : un héros à terre, une troupe autorisée et une case adjacente libre.',
      )
}

function leaveCopy(leaveAllowed: boolean): TroopChoice {
  const title = uiText('Leave on the map', 'Laisser sur la carte')
  const description = uiText(
    'Choose the quantity and an adjacent tile.',
    'Choisis la quantité et une case adjacente.',
  )
  const disabled = !leaveAllowed

  return { title, description, disabled }
}

function dismissCopy(dismissAllowed: boolean): TroopChoice {
  const title = uiText('Dismiss', 'Renvoyer')
  const description = uiText(
    'The troop leaves permanently. Confirmation required.',
    'La troupe part définitivement. Confirmation requise.',
  )
  const disabled = !dismissAllowed

  return { title, description, disabled }
}

function displayOf(view: TroopView): TroopActionsDisplay {
  const { army, unit, confirming, pending, dismiss, leave, message } = view
  const title = uiText('Manage troop', 'Gérer la troupe')
  const unitName = unit.name ?? ''
  const unitLabel = `${unitName} × ${unit.count}`
  const armyName = army.name ?? ''
  const confirmation = confirming ? confirmationCopy() : null
  const leaveChoice = leaveCopy(leave)
  const dismissChoice = dismissCopy(dismiss)
  const stackRestriction = lastStackNote(view)
  const leaveRestriction = leaveNote(view)
  const statusMessage = pending
    ? uiText('Waiting for the game…', 'En attente du jeu…')
    : message
  const confirmLabel = uiText('Dismiss permanently', 'Renvoyer définitivement')
  const confirmDisabled = pending || !dismiss
  const backLabel = confirming
    ? uiText('Cancel', 'Annuler')
    : uiText('Back', 'Retour')

  return {
    title,
    unitLabel,
    armyName,
    confirmation,
    leaveChoice,
    dismissChoice,
    lastStackNote: stackRestriction,
    leaveNote: leaveRestriction,
    statusMessage,
    confirmLabel,
    confirmDisabled,
    backLabel,
    pending,
  }
}

function createTroopPanel(root: HTMLElement) {
  const panel = document.createElement('section')
  const opener = createDialogOpener()
  let signature = ''
  panel.className = 'progression-page troop-actions-page'
  useScreenComponents(panel)
  panel.setAttribute('role', 'dialog')
  panel.setAttribute('aria-modal', 'true')
  panel.setAttribute('aria-labelledby', 'troop-actions-title')

  return {
    element: panel,
    mount() {
      opener.remember()
      root.append(panel)
    },
    unmount() {
      signature = ''
      root.removeAttribute('data-troop-actions')
      restoreMovedActions(panel)
      panel.remove()
      useModalBoundary(panel)
      opener.restore()
    },
    paint(view: TroopView, context: unknown) {
      const key = JSON.stringify([view, context, getLanguage()])
      if (key === signature) return

      signature = key
      root.setAttribute('data-troop-actions', '')
      restoreMovedActions(panel)
      paintTroopActions(panel, displayOf(view))
    },
    focusFirst: (selector: string) =>
      panel.querySelector<HTMLButtonElement>(selector)?.focus(),
  }
}

function viewOf(
  state: TroopActionState,
  selection: Selection,
  progress: Progress,
): TroopView {
  const { army, slot } = selection
  const current = troopActionCapabilities(state, army, slot)

  return {
    ...current,
    ...progress,
    army: required(current.army, 'army'),
    unit: required(current.unit, 'troop'),
    inTown: state.mode === 'town',
  }
}

const isSelected = (
  { mode, turn }: TroopActionState,
  unit: Troop | null | undefined,
  selection: Selection,
) =>
  Boolean(turn) &&
  mode === selection.mode &&
  unit?.id === selection.id &&
  unit.count === selection.count

export function createTroopActions({
  root,
  command,
  onLeave,
}: TroopActionOptions) {
  const panel = createTroopPanel(root)
  const answer = createTimer(answerLimit, reportSilence)
  let state: TroopActionState = {}
  let selection: Selection | null = null
  let progress = idle

  function close() {
    if (!selection) return

    selection = null
    answer.stop()
    panel.unmount()
  }

  function render() {
    const current = required(selection, 'troop selection')
    panel.paint(viewOf(state, current, progress), [current, state.turn])
  }

  function advance(change: Partial<Progress>) {
    progress = { ...progress, ...change }
    render()
  }

  function reportSilence() {
    const message = uiText(
      'Dismissal not confirmed. Check the troop and try again.',
      'Renvoi non confirmé. Vérifie la troupe puis réessaie.',
    )
    advance({ pending: false, message })
  }

  function confirmDismissal({ army, slot, id: unitId, count }: Selection) {
    progress = { ...progress, pending: true }
    answer.start()
    armyOrders.dismissTroop(command, { armyId: army, slot }, unitId, count)
    if (selection) render()
  }

  function choose(action: string | undefined, current: Selection) {
    if (action === 'confirm') confirmDismissal(current)
    else if (action === 'dismiss') {
      advance({ confirming: true })
      panel.focusFirst('[data-troop-action=back]')
    } else if (progress.confirming) advance({ confirming: false })
    else {
      close()
      if (action === 'leave') onLeave(current.slot)
    }
  }

  panel.element.addEventListener('click', (event) => {
    const button = closestTarget<HTMLButtonElement>(
      event,
      '[data-troop-action]',
    )
    if (button && !button.disabled && !progress.pending && selection)
      choose(button.dataset['troopAction'], selection)
  })

  return {
    show(army: number, slot: number) {
      const { unit } = troopActionCapabilities(state, army, slot)
      if (!unit) return

      if (!selection) panel.mount()

      const { id: unitId, count } = unit
      selection = { army, slot, id: unitId, count, mode: state.mode }
      progress = idle
      render()
      useModalBoundary(panel.element)
      panel.focusFirst('button:not(:disabled)')
    },
    update(next: TroopActionState) {
      state = next
      if (!selection) return

      const { army, slot } = selection
      const { unit } = troopActionCapabilities(state, army, slot)
      if (isSelected(state, unit, selection)) render()
      else close()
    },
    close,
  }
}
