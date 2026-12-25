const canFocus = (element) => 'focus' in element
function focusedElement() {
  const { activeElement } = document
  return activeElement && canFocus(activeElement) ? activeElement : null
}
export function createDialogOpener() {
  let opener = null
  return {
    remember(trigger) {
      opener = trigger || focusedElement()
    },
    restore() {
      if (opener?.isConnected) opener.focus({ preventScroll: true })
      opener = null
    },
  }
}
