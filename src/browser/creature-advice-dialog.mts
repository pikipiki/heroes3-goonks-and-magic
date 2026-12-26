import { closestTarget } from './closest-target.mjs'
import { escapeUI } from './ui/material-components.mjs'
import { useModalBoundary } from './ui/modal-boundary.mjs'
import {
  disposeMaterialRoot,
  showCreatureAdviceContent,
} from './ui/mui-runtime.mjs'
import type {
  AdviceDialogOptions,
  AdviceTrigger,
} from './creature-advice-dialog.types.mjs'

const infoIcon =
  '<svg class="exchange-advice-trigger__icon" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="7.5" r="1.4" fill="currentColor"/><path d="M12 11v6" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>'

export function adviceTriggerMarkup({
  unit,
  advice,
  attrs = '',
  extraClass = '',
}: AdviceTrigger) {
  return `<button type="button" class="exchange-advice-trigger${extraClass ? ` ${extraClass}` : ''}" ${attrs} data-verdict="${advice.verdict}" aria-label="${escapeUI(`${unit.name} : ${advice.headline}`)}" title="${escapeUI(advice.headline)}">${infoIcon}</button>`
}

function dismissOutside(dialog: HTMLDialogElement) {
  let pressedOutside = false

  const outside = ({ clientX, clientY }: PointerEvent) => {
    const { left, right, top, bottom } = dialog.getBoundingClientRect()

    return (
      clientX < left || clientX > right || clientY < top || clientY > bottom
    )
  }

  dialog.addEventListener('pointerdown', (event) => {
    pressedOutside = outside(event)
  })
  dialog.addEventListener('pointerup', (event) => {
    if (pressedOutside && outside(event)) dialog.close()

    pressedOutside = false
  })
}

function removeAdviceDialog(dialog: Element): void {
  disposeMaterialRoot(dialog, false)
  dialog.remove()
}

export function openCreatureAdviceDialog(
  options: AdviceDialogOptions,
): HTMLDialogElement {
  const {
    container,
    unit,
    advice,
    fr: french,
    select,
    belowTop = false,
  } = options
  const previous = container.querySelector('dialog.exchange-advice-dialog')
  if (previous) {
    removeAdviceDialog(previous)
  }

  const dialog = document.createElement('dialog')
  dialog.className = `exchange-advice-dialog${belowTop ? ' exchange-advice-dialog--below-top' : ''} MuiDialog-paper`
  dialog.setAttribute('aria-labelledby', 'exchange-advice-title')
  dismissOutside(dialog)

  function chooseAction(event: Event): void {
    const button = closestTarget(event, 'button')
    if (!button || !dialog.open) {
      return
    }

    if (button.hasAttribute('data-advice-close')) {
      dialog.close('close')
    } else if (button.hasAttribute('data-advice-select') && select) {
      dialog.close('select')
      select.onSelect()
    }
  }

  function releaseAdvice(): void {
    dialog.returnValue = ''
    removeAdviceDialog(dialog)
  }

  const language = french ? 'fr' : 'en'
  showCreatureAdviceContent(dialog, {
    unit,
    advice,
    language,
    selectionLabel: select?.label,
  })
  dialog.addEventListener('click', chooseAction)
  dialog.addEventListener('close', releaseAdvice)
  container.append(dialog)
  useModalBoundary(dialog)
  dialog.showModal()
  dialog.querySelector<HTMLButtonElement>('[data-advice-close]')?.focus()

  return dialog
}
