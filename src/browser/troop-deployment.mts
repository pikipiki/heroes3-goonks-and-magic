import { closestTarget } from './closest-target.mjs'
import { armyOrders } from './engine/army-orders.mjs'
import { readTroopDeployment } from './engine/state-check.mjs'
import { required } from './required-value.mjs'
import {
  deploymentPanel,
  paintControls,
  paintQuantity,
  paintTroopOptions,
} from './troop-deployment-controls.mjs'
import {
  deploymentMessage,
  mountDeploymentPage,
  paintDeploymentDirections,
  paintDeploymentLabels,
} from './troop-deployment-page.mjs'
import {
  chooseDeploymentSlot,
  clampDeploymentCount,
  isValidDeploymentCount,
} from './troop-deployment-selection.mjs'
import { startWait } from './timed-wait.mjs'
import { useModalBoundary } from './ui/modal-boundary.mjs'
import type { TroopDeploymentPayload } from './engine/troop-deployment-schema.mjs'
import type { HeroState } from './hero-sheet-data.mjs'
import type {
  DeploymentAttempt,
  DeploymentDraft,
  DeploymentSession,
  DeploymentTarget,
  TroopDeployment,
  TroopDeploymentOptions,
} from './troop-deployment.types.mjs'

const DEPLOYMENT_ACK_DEADLINE = 5000

function waitForDeploymentAcknowledgement(
  revision: number,
  expire: (attempt: DeploymentAttempt) => void,
): DeploymentAttempt {
  const wait = startWait(DEPLOYMENT_ACK_DEADLINE)
  const attempt = { revision, cancel: wait.cancel }

  void wait.finished.then(() => expire(attempt))

  return attempt
}

function closeDeployment(session: DeploymentSession): void {
  const { draft, panel, root, pending } = session
  if (!draft) {
    return
  }

  session.draft = undefined
  pending?.cancel()
  session.pending = undefined
  root.removeAttribute('data-troop-deployment')
  panel.remove()
  useModalBoundary(panel)
  const { opener } = draft
  if (opener instanceof HTMLElement && opener.isConnected) {
    opener.focus({ preventScroll: true })
  }
}

function paintDeployment(
  session: DeploymentSession,
  draft: DeploymentDraft,
): void {
  const payload = required(session.payload, 'deployment snapshot')
  const troops = payload.troops
  const troop = troops?.find((candidate) => candidate.slot === draft.slot)
  if (!troops || !troop) {
    closeDeployment(session)

    return
  }

  const target = selectedTarget(payload, draft)
  const waiting = session.pending !== undefined

  session.root.toggleAttribute('data-troop-deployment', true)
  paintDeploymentLabels(draft.page)
  paintTroopOptions(draft, troops)
  paintQuantity(draft, troop.maximum, waiting)
  paintDeploymentDirections(
    draft.page,
    payload.targets,
    draft.direction,
    waiting,
  )
  paintControls(draft, troop, target, waiting)
}

function selectedTarget(
  payload: TroopDeploymentPayload,
  draft: DeploymentDraft,
): DeploymentTarget | undefined {
  return payload.targets.find(
    (candidate) => candidate.direction === draft.direction,
  )
}

function selectedMaximum(
  session: DeploymentSession,
  draft: DeploymentDraft,
): number {
  const payload = required(session.payload, 'deployment snapshot')
  const troops = required(payload.troops, 'deployment troops')
  const troop = troops.find((candidate) => candidate.slot === draft.slot)

  return required(troop, 'selected deployment troop').maximum
}

function showDeployment(
  session: DeploymentSession,
  requestedSlot: number,
): void {
  const payload = session.payload
  const slot = chooseDeploymentSlot(payload?.troops, requestedSlot)
  if (slot === undefined) {
    return
  }

  const heroId = required(payload, 'deployment snapshot').heroId
  let { draft } = session
  if (!draft) {
    const opener = document.activeElement
    session.root.append(session.panel)
    const page = mountDeploymentPage(session.panel)
    draft = {
      heroId,
      slot,
      count: 1,
      direction: null,
      page,
      opener,
      message: undefined,
      troopListKey: undefined,
    }
    session.draft = draft
  }

  draft.slot = slot
  draft.count = 1
  draft.direction = null
  draft.message = undefined
  draft.page.controls.takeBack.checked = false
  paintDeployment(session, draft)
  useModalBoundary(session.panel)
}

function updateDeployment(session: DeploymentSession, state: HeroState): void {
  const { draft, pending } = session
  const onHeroTurn = state.mode === 'hero' && state.turn
  const next = onHeroTurn ? readTroopDeployment(state.troopDeployment) : null
  const heroChanged = draft !== undefined && next?.heroId !== draft.heroId

  if (!next || heroChanged) {
    session.payload = next
    closeDeployment(session)

    return
  }

  if (pending) {
    if (next.revision !== pending.revision) {
      session.payload = next
      closeDeployment(session)
    }

    return
  }

  session.payload = next
  if (draft) {
    paintDeployment(session, draft)
  }
}

function submitDeployment(
  session: DeploymentSession,
  draft: DeploymentDraft,
): boolean {
  const payload = required(session.payload, 'deployment snapshot')
  const target = selectedTarget(payload, draft)
  const { count, heroId, slot, page } = draft
  const amountMatches = Number(page.controls.count.value) === count
  const validCount = isValidDeploymentCount(
    count,
    selectedMaximum(session, draft),
  )
  const validDraft = amountMatches && validCount
  if (!target?.available || !validDraft) {
    return false
  }

  session.pending = waitForDeploymentAcknowledgement(
    payload.revision,
    (attempt) => {
      if (session.pending !== attempt) {
        return
      }

      session.pending = undefined
      draft.message = deploymentMessage('deployment.timeout')
      paintDeployment(session, draft)
    },
  )
  const { direction } = target
  const takeBack = page.controls.takeBack.checked

  armyOrders.deployTroop(session.command, {
    heroId,
    slot,
    count,
    direction,
    takeBack,
  })

  return true
}

function editQuantity(session: DeploymentSession, event: Event): void {
  const { draft, pending } = session
  if (!draft || pending) {
    return
  }

  const { count, range } = draft.page.controls
  const { target } = event
  if (target !== count && target !== range) {
    return
  }

  const input = target === count ? count : range
  const value = Number(input.value)
  if (isValidDeploymentCount(value, selectedMaximum(session, draft))) {
    draft.count = value
  }

  paintDeployment(session, draft)
}

function commitField(session: DeploymentSession, event: Event): void {
  const { draft, pending } = session
  if (!draft || pending) {
    return
  }

  const { troop, count } = draft.page.controls
  if (event.target === troop) {
    draft.slot = Number(troop.value)
    draft.count = 1
    draft.message = undefined
  }

  if (event.target === count) {
    count.value = String(draft.count)
  }

  paintDeployment(session, draft)
}

function pressButton(session: DeploymentSession, event: MouseEvent): void {
  const { draft, pending } = session
  if (!draft || pending) {
    return
  }

  const button = closestTarget<HTMLButtonElement>(event, 'button')
  if (button === null || button.disabled) {
    return
  }

  const { back, max: maximumButton, confirm } = draft.page.controls
  if (button === back) {
    closeDeployment(session)

    return
  }

  const { deployDirection, deployDelta } = button.dataset
  if (deployDirection !== undefined) {
    draft.direction = Number(deployDirection)
  }

  if (deployDelta !== undefined) {
    const requested = draft.count + Number(deployDelta)
    draft.count = clampDeploymentCount(
      requested,
      selectedMaximum(session, draft),
    )
  }

  if (button === maximumButton) {
    draft.count = Math.max(1, selectedMaximum(session, draft))
  }

  if (button === confirm && !submitDeployment(session, draft)) {
    return
  }

  if (session.draft) {
    paintDeployment(session, session.draft)
  }
}

export function createTroopDeployment(
  options: TroopDeploymentOptions,
): TroopDeployment {
  const panel = deploymentPanel()
  const session: DeploymentSession = {
    ...options,
    panel,
    payload: null,
    draft: undefined,
    pending: undefined,
  }

  panel.addEventListener('input', (event) => editQuantity(session, event))
  panel.addEventListener('change', (event) => commitField(session, event))
  panel.addEventListener('click', (event) => pressButton(session, event))

  function show(slot: number): void {
    showDeployment(session, slot)
  }

  function update(state: HeroState): void {
    updateDeployment(session, state)
  }

  function paint(): boolean {
    return session.draft !== undefined
  }

  return { show, update, paint }
}
