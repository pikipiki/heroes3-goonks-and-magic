import { createStateStore } from './engine/state-store.mjs'
import { useScreenComponents } from './ui/material-components.mjs'
import {
  disposeMaterialRoot,
  showSessionRecovery,
  updateScreen,
} from './ui/mui-runtime.mjs'
import type { StateSource } from './engine/state-store.mjs'
import type { RecoveryInfo } from './recovery-progress.mjs'

export interface SessionRecoveryServices {
  readonly state: StateSource<RecoveryInfo>
  readonly titleId: string
  readonly dismiss: () => void
}

export interface RecoveryDialog {
  readonly paint: (recovery: RecoveryInfo) => void
  readonly dispose: () => void
}

const TITLE_ID = 'session-recovery-title'

const NOTHING_TO_RESUME: RecoveryInfo = {
  phase: 'idle',
  error: undefined,
  save: undefined,
  scenario: undefined,
  busy: false,
  canDismiss: false,
  requiresReload: false,
}

function keepKeysInside(event: KeyboardEvent): void {
  if (event.key !== 'Escape') {
    event.stopPropagation()
  }
}

export function createRecoveryDialog(
  page: Document,
  dismiss: () => void,
): RecoveryDialog {
  const state = createStateStore(NOTHING_TO_RESUME)
  const dialog = page.createElement('dialog')

  function paint(recovery: RecoveryInfo): void {
    const isShown = recovery.busy || recovery.phase === 'failed'

    dialog.dataset['busy'] = String(recovery.busy)
    updateScreen(() => state.publish(recovery))

    if (isShown && !dialog.open) {
      dialog.showModal()
    } else if (!isShown && dialog.open) {
      dialog.close()
    }
  }

  function dispose(): void {
    dialog.close()
    disposeMaterialRoot(dialog)
    dialog.remove()
  }

  function dismissOnCancel(event: Event): void {
    event.preventDefault()
    dismiss()
  }

  dialog.className = 'session-recovery'
  dialog.setAttribute('aria-labelledby', TITLE_ID)
  page.body.append(dialog)
  showSessionRecovery(dialog, { state, titleId: TITLE_ID, dismiss })
  useScreenComponents(dialog)
  dialog.addEventListener('cancel', dismissOnCancel)
  dialog.addEventListener('keydown', keepKeysInside)

  return { paint, dispose }
}
