const SHIELD_DURATION = 900
const TOUCH_POINTERS: readonly string[] = ['touch', 'pen']

export function handlesOwnPress(button: HTMLElement): boolean {
  return (
    button.dataset['directPress'] === 'true' ||
    button.hasAttribute('data-ui-accordion-summary')
  )
}

function isPointerPress(event: MouseEvent): boolean {
  return (
    event.detail > 0 ||
    ('pointerType' in event &&
      TOUCH_POINTERS.includes(String(event.pointerType)))
  )
}

export function shieldFromLateClicks(
  page: Document,
  clock: () => number = () => performance.now(),
): () => void {
  let until = -Infinity

  function raise(): void {
    until = clock() + SHIELD_DURATION
  }

  function lower(): void {
    until = -Infinity
  }

  function stopLateClick(event: MouseEvent): void {
    if (clock() < until && isPointerPress(event)) {
      event.preventDefault()
      event.stopImmediatePropagation()
    }
  }

  page.addEventListener('pointerdown', lower, true)
  page.addEventListener('click', stopLateClick, true)

  return raise
}
