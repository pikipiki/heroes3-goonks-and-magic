const SHIELD_DURATION = 900
const TOUCH_POINTERS = ['touch', 'pen']
export function handlesOwnPress(button) {
  return (
    button.dataset['directPress'] === 'true' ||
    button.hasAttribute('data-ui-accordion-summary')
  )
}
function isPointerPress(event) {
  return (
    event.detail > 0 ||
    ('pointerType' in event &&
      TOUCH_POINTERS.includes(String(event.pointerType)))
  )
}
export function shieldFromLateClicks(page, clock = () => performance.now()) {
  let until = -Infinity
  function raise() {
    until = clock() + SHIELD_DURATION
  }
  function lower() {
    until = -Infinity
  }
  function stopLateClick(event) {
    if (clock() < until && isPointerPress(event)) {
      event.preventDefault()
      event.stopImmediatePropagation()
    }
  }
  page.addEventListener('pointerdown', lower, true)
  page.addEventListener('click', stopLateClick, true)
  return raise
}
