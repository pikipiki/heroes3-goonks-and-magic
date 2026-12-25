const canFocus = (element: Element): element is HTMLElement =>
  'focus' in element

function focusedElement() {
  const { activeElement } = document

  return activeElement && canFocus(activeElement) ? activeElement : null
}

export function createDialogOpener() {
  let opener: HTMLElement | null = null

  return {
    remember(trigger?: HTMLElement | null) {
      opener = trigger || focusedElement()
    },
    restore() {
      if (opener?.isConnected) opener.focus({ preventScroll: true })

      opener = null
    },
  }
}
