export interface WakeRecoveryOptions {
  readonly root: HTMLElement
  readonly isTyping: () => boolean
  readonly onChange: () => void
  readonly onReturn: () => void
  readonly onSettled: () => void
}

const passiveCapture = { capture: true, passive: true }

function resetDocumentScroll(root: HTMLElement): void {
  window.scrollTo(0, 0)
  for (const element of [document.documentElement, document.body, root]) {
    element.scrollTop = 0
    element.scrollLeft = 0
  }
}

export function connectWakeRecovery({
  root,
  isTyping,
  onChange,
  onReturn,
  onSettled,
}: WakeRecoveryOptions): void {
  let settling = false

  const finish = () => {
    settling = false
  }

  const finishWhileTyping = () => {
    if (isTyping()) finish()
  }

  const undoScroll = () => {
    finishWhileTyping()
    if (settling) resetDocumentScroll(root)
  }

  const wake = () => {
    settling = !document.hidden
    onChange()
    if (document.hidden) return

    onReturn()
    resetDocumentScroll(root)
    onSettled()
  }

  document.addEventListener('scroll', undoScroll, passiveCapture)
  for (const action of ['pointerdown', 'keydown'])
    document.addEventListener(action, finish, passiveCapture)

  document.addEventListener('focusin', finishWhileTyping)
  window.addEventListener('focus', wake)
  window.addEventListener('pageshow', wake)
  document.addEventListener('visibilitychange', wake)
}
